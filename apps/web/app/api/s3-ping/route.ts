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
  const args = isWin ? ["-n", "2", "-w", "2000", ip] : ["-c", "2", "-W", "2", ip];
  const startedAt = Date.now();

  try {
    const { stdout } = await execFileAsync("ping", args, { timeout: 4500 });
    const replied = isWin
      ? /TTL=/i.test(stdout)
      : /1 received|2 received|bytes from/i.test(stdout);
    if (replied) {
      return NextResponse.json({
        configured: true,
        online: true,
        ip,
        latencyMs: Math.max(1, Math.round((Date.now() - startedAt) / 2)),
        checkedAt: new Date().toISOString(),
      });
    }
  } catch {
    // Jika ping di dalam Docker terbentur subnet 172.17.x.x (docker0),
    // lanjutkan ke helper ping di host Windows via host.docker.internal
  }

  // Fallback: tanyakan ke Host Ping Helper (mengatasi bentrok subnet 172.17.0.0/16 di Docker)
  const hostHelperUrl =
    process.env.S3_PING_PROXY_URL || "http://host.docker.internal:4099/ping";
  try {
    const proxyRes = await fetch(
      `${hostHelperUrl}?ip=${encodeURIComponent(ip)}`,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(5500),
      }
    );
    if (proxyRes.ok) {
      const data = (await proxyRes.json()) as {
        online?: boolean;
        latencyMs?: number | null;
        checkedAt?: string;
      };
      return NextResponse.json({
        configured: true,
        online: Boolean(data.online),
        ip,
        latencyMs: data.latencyMs ?? null,
        checkedAt: data.checkedAt ?? new Date().toISOString(),
      });
    }
  } catch {
    // Host helper tidak aktif -> kembalikan offline
  }

  return NextResponse.json({
    configured: true,
    online: false,
    ip,
    latencyMs: null,
    checkedAt: new Date().toISOString(),
  });
}
