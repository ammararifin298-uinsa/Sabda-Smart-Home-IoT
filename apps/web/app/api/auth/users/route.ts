import { NextResponse } from "next/server";
import {
  FALLBACK_ACCOUNTS,
  getGatewayBaseUrl,
  getSessionUser,
} from "@/lib/auth-session";

export async function GET() {
  try {
    const res = await fetch(`${getGatewayBaseUrl()}/api/auth/users`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const data = await res.json();
      return NextResponse.json({ ...data, source: "postgres" });
    }
  } catch {
    // Fallback ke daftar akun demo jika backend tidak terjangkau
  }
  return NextResponse.json({
    users: FALLBACK_ACCOUNTS.map(({ password: _p, ...u }) => u),
    source: "demo",
  });
}

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    return NextResponse.json(
      { error: "Hanya Admin yang dapat menambahkan akun keluarga." },
      { status: 403 }
    );
  }
  try {
    const body = await req.json();
    const res = await fetch(`${getGatewayBaseUrl()}/api/auth/users`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(4000),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { error: "Database PostgreSQL tidak terjangkau saat ini." },
      { status: 503 }
    );
  }
}

export async function DELETE(req: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    return NextResponse.json(
      { error: "Hanya Admin yang dapat menghapus akun." },
      { status: 403 }
    );
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID wajib diisi." }, { status: 400 });
  }
  try {
    const res = await fetch(`${getGatewayBaseUrl()}/api/auth/users/${id}`, {
      method: "DELETE",
      signal: AbortSignal.timeout(4000),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { error: "Database PostgreSQL tidak terjangkau saat ini." },
      { status: 503 }
    );
  }
}
