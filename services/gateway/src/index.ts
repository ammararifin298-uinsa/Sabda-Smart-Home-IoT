import crypto from "node:crypto";
import express from "express";
import type { Request, Response, NextFunction } from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import { WebSocketServer, WebSocket } from "ws";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

const PORT = Number(process.env.PORT ?? 4000);
const STARTED_AT = Date.now();

const targets = {
  telemetry: process.env.TELEMETRY_SERVICE_URL ?? "http://localhost:4001",
  relay: process.env.RELAY_SERVICE_URL ?? "http://localhost:4002",
  device: process.env.DEVICE_SERVICE_URL ?? "http://localhost:4003",
  activity: process.env.ACTIVITY_SERVICE_URL ?? "http://localhost:4004",
};

// Security headers + Request ID + Structured Observability (diadaptasi dari Cloud-Computing)
app.use((req: Request, res: Response, next: NextFunction) => {
  const reqId =
    (req.headers["x-request-id"] as string | undefined) || crypto.randomUUID();
  const start = Date.now();

  res.setHeader("X-Request-ID", reqId);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Access-Control-Allow-Origin",
    process.env.CORS_ORIGIN ?? "http://localhost:3000"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "content-type, x-device-token, x-request-id"
  );
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET,POST,PUT,PATCH,DELETE,OPTIONS"
  );

  res.on("finish", () => {
    if (req.path === "/health" || req.path === "/api/health") return;
    console.log(
      JSON.stringify({
        ts: new Date().toISOString(),
        service: "gateway",
        reqId,
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        ms: Date.now() - start,
      })
    );
  });

  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

async function probeService(name: string, baseUrl: string) {
  const t0 = Date.now();
  try {
    const r = await fetch(`${baseUrl}/health`, {
      signal: AbortSignal.timeout(1500),
    });
    const body = await r.json().catch(() => ({}));
    return {
      name,
      ok: r.ok,
      ms: Date.now() - t0,
      db: (body as { db?: string }).db ?? null,
    };
  } catch {
    return { name, ok: false, ms: Date.now() - t0, db: null };
  }
}

app.get(["/health", "/api/health"], async (_req, res) => {
  const checks = await Promise.all(
    Object.entries(targets).map(([name, url]) => probeService(name, url))
  );
  const allOk = checks.every((c) => c.ok);
  res.status(allOk ? 200 : 503).json({
    ok: allOk,
    service: "gateway",
    uptime_s: Math.floor((Date.now() - STARTED_AT) / 1000),
    services: checks,
  });
});

// Tangani POST /api/relay secara langsung agar perintah bisa di-push instan ke ESP32 via WebSocket.
const deviceSockets = new Map<string, { ws: WebSocket; token: string }>();

app.post("/api/relay", express.json({ limit: "16kb" }), async (req, res) => {
  try {
    const upstream = await fetch(`${targets.relay}/api/relay`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(req.body ?? {}),
      signal: AbortSignal.timeout(5000),
    });
    const text = await upstream.text();
    let parsed: { commands?: Array<{ id: number; device_id: string; lampu: string; nyala: boolean; state: string }> } | null = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }

    if (upstream.ok && Array.isArray(parsed?.commands)) {
      const byDevice = new Map<string, typeof parsed.commands>();
      for (const cmd of parsed.commands) {
        if (cmd.state !== "pending") continue;
        const list = byDevice.get(cmd.device_id) ?? [];
        list.push(cmd);
        byDevice.set(cmd.device_id, list);
      }
      for (const [deviceId, cmds] of byDevice) {
        const entry = deviceSockets.get(deviceId);
        if (entry && entry.ws.readyState === WebSocket.OPEN) {
          entry.ws.send(JSON.stringify({ type: "command", perintah: cmds }));
        }
      }
    }

    res.status(upstream.status);
    res.setHeader("content-type", upstream.headers.get("content-type") ?? "application/json");
    res.send(text);
  } catch (err) {
    res.status(502).json({ error: "relay-command-service tidak tersedia", detail: String(err) });
  }
});

// Jangan pasang body parser sebelum proxy.
app.use(
  createProxyMiddleware({
    target: targets.telemetry,
    changeOrigin: true,
    pathFilter: "/api/telemetry",
  })
);
app.use(
  createProxyMiddleware({
    target: targets.relay,
    changeOrigin: true,
    pathFilter: "/api/relay",
  })
);
app.use(
  createProxyMiddleware({
    target: targets.device,
    changeOrigin: true,
    pathFilter: "/api/devices",
  })
);
app.use(
  createProxyMiddleware({
    target: targets.device,
    changeOrigin: true,
    pathFilter: "/api/auth",
  })
);
app.use(
  createProxyMiddleware({
    target: targets.activity,
    changeOrigin: true,
    pathFilter: "/api/activity",
  })
);

const server = app.listen(PORT, "0.0.0.0", () => {
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  console.log(
    JSON.stringify({
      ts: new Date().toISOString(),
      service: "gateway",
      event: "started",
      port: PORT,
    })
  );
});

const wss = new WebSocketServer({ noServer: true });
const aliveMap = new WeakMap<WebSocket, boolean>();

server.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
  if (url.pathname !== "/ws/device") {
    socket.destroy();
    return;
  }

  const deviceId = url.searchParams.get("device_id") || "sabda-node-01";
  const token =
    url.searchParams.get("token") ||
    (req.headers["x-device-token"] as string | undefined) ||
    "";

  wss.handleUpgrade(req, socket, head, (ws) => {
    const prev = deviceSockets.get(deviceId);
    if (prev && prev.ws !== ws && prev.ws.readyState === WebSocket.OPEN) {
      prev.ws.close(1000, "replaced");
    }
    deviceSockets.set(deviceId, { ws, token });
    aliveMap.set(ws, true);
    ws.send(JSON.stringify({ type: "connected", device_id: deviceId }));
    console.log(
      JSON.stringify({
        ts: new Date().toISOString(),
        service: "gateway",
        event: "ws_device_connected",
        device_id: deviceId,
      })
    );

    ws.on("pong", () => aliveMap.set(ws, true));

    ws.on("message", async (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          ack?: number[];
          lampu?: Record<string, boolean>;
          sensor?: Record<string, unknown>;
          rssi?: number;
          uptime_s?: number;
        };
        if (msg.type === "ack" && msg.lampu && msg.sensor) {
          await fetch(`${targets.telemetry}/api/telemetry`, {
            method: "POST",
            headers: {
              "content-type": "application/json",
              ...(token ? { "x-device-token": token } : {}),
            },
            body: JSON.stringify({
              device_id: deviceId,
              event: "perubahan",
              ack: Array.isArray(msg.ack) ? msg.ack : [],
              lampu: msg.lampu,
              sensor: msg.sensor,
              rssi: msg.rssi ?? -50,
              uptime_s: msg.uptime_s ?? 0,
            }),
            signal: AbortSignal.timeout(4000),
          });
        }
      } catch {
        // ignore malformed frames
      }
    });

    ws.on("close", () => {
      const cur = deviceSockets.get(deviceId);
      if (cur?.ws === ws) deviceSockets.delete(deviceId);
      console.log(
        JSON.stringify({
          ts: new Date().toISOString(),
          service: "gateway",
          event: "ws_device_disconnected",
          device_id: deviceId,
        })
      );
    });
  });
});

const wsHeartbeat = setInterval(() => {
  for (const [deviceId, entry] of deviceSockets) {
    if (aliveMap.get(entry.ws) === false) {
      entry.ws.terminate();
      deviceSockets.delete(deviceId);
      continue;
    }
    aliveMap.set(entry.ws, false);
    if (entry.ws.readyState === WebSocket.OPEN) {
      entry.ws.ping();
    }
  }
}, 20_000);
wsHeartbeat.unref();

function gracefulShutdown(signal: string) {
  console.log(
    JSON.stringify({
      ts: new Date().toISOString(),
      service: "gateway",
      event: "shutdown",
      signal,
    })
  );
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
