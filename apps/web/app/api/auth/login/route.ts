import { NextResponse } from "next/server";
import {
  FALLBACK_ACCOUNTS,
  getDemoPassword,
  getGatewayBaseUrl,
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_OPTIONS,
  signSessionToken,
  type AuthUser,
} from "@/lib/auth-session";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    let user: AuthUser | null = null;
    let backendReachable = false;

    try {
      const upstream = await fetch(`${getGatewayBaseUrl()}/api/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
        cache: "no-store",
        signal: AbortSignal.timeout(3000),
      });
      backendReachable = true;

      if (upstream.ok) {
        const data = (await upstream.json()) as { user: AuthUser };
        user = { ...data.user, authMode: "postgres" };
      } else if (upstream.status === 401 || upstream.status === 400) {
        const errData = (await upstream.json().catch(() => ({}))) as {
          error?: string;
        };
        return NextResponse.json(
          { error: errData.error || "Email atau kata sandi tidak cocok." },
          { status: 401 }
        );
      }
    } catch {
      backendReachable = false;
    }

    // Zero-error fallback jika PostgreSQL / gateway belum menyala
    if (!user && !backendReachable) {
      const match = FALLBACK_ACCOUNTS.find(
        (acc) =>
          acc.email === email && getDemoPassword(acc.email) === password
      );
      if (!match) {
        return NextResponse.json(
          { error: "Email atau kata sandi tidak cocok." },
          { status: 401 }
        );
      }
      user = {
        id: match.id,
        email: match.email,
        name: match.name,
        role: match.role,
        relation: match.relation,
        authMode: "demo",
      };
    }

    if (!user) {
      return NextResponse.json(
        { error: "Gagal memverifikasi akun." },
        { status: 401 }
      );
    }

    const token = signSessionToken(user);
    const res = NextResponse.json({ authenticated: true, user });
    res.cookies.set(SESSION_COOKIE_NAME, token, SESSION_COOKIE_OPTIONS);
    return res;
  } catch {
    return NextResponse.json(
      { error: "Permintaan login tidak valid." },
      { status: 400 }
    );
  }
}
