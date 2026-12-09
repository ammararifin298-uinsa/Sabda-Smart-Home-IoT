import http from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const PORT = Number(process.env.S3_PING_HELPER_PORT || 4099);
const IPV4_REGEX =
  /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;

const server = http.createServer(async (req, res) => {
  res.setHeader("content-type", "application/json; charset=utf-8");
  const url = new URL(req.url || "/", `http://127.0.0.1:${PORT}`);

  if (url.pathname !== "/ping") {
    res.writeHead(404);
    res.end(JSON.stringify({ ok: false, error: "Not found" }));
    return;
  }

  const ip = (url.searchParams.get("ip") || "").trim();
  if (!IPV4_REGEX.test(ip)) {
    res.writeHead(400);
    res.end(JSON.stringify({ online: false, error: "Invalid IPv4" }));
    return;
  }

  const startedAt = Date.now();
  try {
    const args =
      process.platform === "win32"
        ? ["-n", "2", "-w", "2000", ip]
        : ["-c", "2", "-W", "2", ip];
    const { stdout } = await execFileAsync("ping", args, { timeout: 5000 });
    const replied =
      process.platform === "win32"
        ? /TTL=/i.test(stdout)
        : /1 received|2 received|bytes from/i.test(stdout);

    res.writeHead(200);
    res.end(
      JSON.stringify({
        online: replied,
        ip,
        latencyMs: replied
          ? Math.max(1, Math.round((Date.now() - startedAt) / 2))
          : null,
        checkedAt: new Date().toISOString(),
      })
    );
  } catch {
    res.writeHead(200);
    res.end(
      JSON.stringify({
        online: false,
        ip,
        latencyMs: null,
        checkedAt: new Date().toISOString(),
      })
    );
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`[sabda-host-ping] Listening on http://0.0.0.0:${PORT}/ping`);
});
