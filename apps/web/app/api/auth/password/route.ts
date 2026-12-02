import { NextResponse } from "next/server";
import {
  getDemoPassword,
  getGatewayBaseUrl,
  getSessionUser,
  setDemoPassword,
} from "@/lib/auth-session";

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json(
      { error: "Sesi login tidak ditemukan. Silakan masuk kembali." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as {
      currentPassword?: string;
      newPassword?: string;
      confirmPassword?: string;
    };

    const currentPassword = String(body.currentPassword ?? "");
    const newPassword = String(body.newPassword ?? "");
    const confirmPassword = String(body.confirmPassword ?? "");

    if (!currentPassword || !newPassword || !confirmPassword) {
      return NextResponse.json(
        { error: "Semua kolom kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: "Kata sandi baru minimal 6 karakter." },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: "Konfirmasi kata sandi baru tidak cocok." },
        { status: 400 }
      );
    }

    if (newPassword === currentPassword) {
      return NextResponse.json(
        { error: "Kata sandi baru harus berbeda dari kata sandi saat ini." },
        { status: 400 }
      );
    }

    // 1. Coba simpan ke PostgreSQL via Gateway (Mode Live)
    try {
      const upstream = await fetch(
        `${getGatewayBaseUrl()}/api/auth/password`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email: session.email,
            currentPassword,
            newPassword,
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(3500),
        }
      );

      const data = (await upstream.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (upstream.ok) {
        return NextResponse.json({
          ok: true,
          mode: "postgres",
          message: "Kata sandi berhasil diperbarui di database PostgreSQL.",
        });
      }

      if (upstream.status === 400 || upstream.status === 401) {
        return NextResponse.json(
          { error: data.error || "Kata sandi saat ini tidak cocok." },
          { status: upstream.status }
        );
      }
    } catch {
      // Gateway / PostgreSQL tidak terjangkau -> lanjut ke fallback Mode Demo
    }

    // 2. Fallback Mode Demo (Vercel / tanpa PostgreSQL)
    const activeDemoPass = getDemoPassword(session.email);
    if (!activeDemoPass || activeDemoPass !== currentPassword) {
      return NextResponse.json(
        { error: "Kata sandi saat ini tidak cocok (Mode Demo)." },
        { status: 401 }
      );
    }

    setDemoPassword(session.email, newPassword);
    return NextResponse.json({
      ok: true,
      mode: "demo",
      message: "Kata sandi berhasil diperbarui pada sesi Mode Demo.",
    });
  } catch {
    return NextResponse.json(
      { error: "Permintaan ganti kata sandi tidak valid." },
      { status: 400 }
    );
  }
}
