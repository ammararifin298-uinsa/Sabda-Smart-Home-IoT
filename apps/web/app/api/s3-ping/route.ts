import { NextRequest, NextResponse } from "next/server";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const IPV4_REGEX =
  /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;

export async function GET(request: NextRequest) {
  const ip = request.nextUrl.searchParams.get("ip")?.trim() ?? "";

  if (!ip) {
    return NextResponse.json({
      configured: false,
      online: false,
      ip: null,
      latencyMs: null,
    });
  }

  if (!IPV4_REGEX.test(ip)) {
    return NextResponse.json(
      {
        configured: false,
        online: false,
        ip,
        error: "Format IPv4 tidak valid.",
      },
      { status: 400 }
    );
  }

  const isWin = process.platform === "win32";
  const args = isWin ? ["-n", "1", "-w", "1000", ip] : ["-c", "1", "-W", "1", ip];
  const startedAt = Date.now();

  try {
    await execFileAsync("ping", args, { timeout: 2200 });
    return NextResponse.json({
      configured: true,
      online: true,
      ip,
      latencyMs: Date.now() - startedAt,
      checkedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({
      configured: true,
      online: false,
      ip,
      latencyMs: null,
      checkedAt: new Date().toISOString(),
    });
  }
}
