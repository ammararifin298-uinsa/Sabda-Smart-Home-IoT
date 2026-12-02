import crypto from "node:crypto";
import express from "express";
import type { Request, Response, NextFunction } from "express";
import { createProxyMiddleware } from "http-proxy-middleware";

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
