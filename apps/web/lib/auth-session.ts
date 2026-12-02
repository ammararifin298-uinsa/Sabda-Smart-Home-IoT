import crypto from "node:crypto";
import { cookies } from "next/headers";

export type UserRole = "admin" | "family";

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  relation: string;
  authMode?: "postgres" | "demo";
}

export const SESSION_COOKIE_NAME = "sabda_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 hari

const AUTH_SECRET =
  process.env.AUTH_SECRET || "sabda-uinsa-smart-home-session-secret-2026";

export const FALLBACK_ACCOUNTS: Array<AuthUser & { password: string }> = [
  {
    id: 1,
    email: "ayah@sabda.id",
    name: "Hendra Wijaya",
    role: "admin",
    relation: "Suami (Admin Rumah)",
    password: process.env.DEFAULT_AYAH_PASSWORD || "ayah123",
    authMode: "demo",
  },
  {
    id: 2,
    email: "ibu@sabda.id",
    name: "Nadia Kusuma",
    role: "family",
    relation: "Istri",
    password: process.env.DEFAULT_IBU_PASSWORD || "ibu123",
    authMode: "demo",
  },
];

// Penyimpanan sementara kata sandi khusus Mode Demo (tanpa PostgreSQL)
const demoPasswordOverrides = new Map<string, string>();

export function getDemoPassword(email: string): string | null {
  const normalized = email.trim().toLowerCase();
  if (demoPasswordOverrides.has(normalized)) {
    return demoPasswordOverrides.get(normalized) ?? null;
  }
  const acc = FALLBACK_ACCOUNTS.find((a) => a.email === normalized);
  return acc ? acc.password : null;
}

export function setDemoPassword(email: string, newPassword: string): void {
  demoPasswordOverrides.set(email.trim().toLowerCase(), newPassword);
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + "=".repeat(padLen), "base64").toString("utf8");
}

export function signSessionToken(user: AuthUser): string {
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      relation: user.relation,
      authMode: user.authMode ?? "postgres",
      exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
    })
  );
  const signature = base64UrlEncode(
    crypto
      .createHmac("sha256", AUTH_SECRET)
      .update(`${header}.${payload}`)
      .digest()
  );
  return `${header}.${payload}.${signature}`;
}

export function verifySessionToken(token: string | undefined): AuthUser | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  const expectedSig = base64UrlEncode(
    crypto
      .createHmac("sha256", AUTH_SECRET)
      .update(`${header}.${payload}`)
      .digest()
  );
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const decoded = JSON.parse(base64UrlDecode(payload)) as {
      sub: number;
      email: string;
      name: string;
      role: UserRole;
      relation: string;
      authMode?: "postgres" | "demo";
      exp: number;
    };
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return {
      id: decoded.sub,
      email: decoded.email,
      name: decoded.name,
      role: decoded.role,
      relation: decoded.relation,
      authMode: decoded.authMode ?? "postgres",
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function getGatewayBaseUrl(): string {
  return process.env.INTERNAL_API_URL || "http://localhost:4000";
}

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: false,
  path: "/",
  maxAge: SESSION_MAX_AGE_SECONDS,
};
