import express from "express";
import pg from "pg";
import { DISCONNECT_AFTER_MS } from "@sabda/contracts";
import type {
  LampKey,
  SensorReading,
  SensorStatus,
  TelemetryRequest,
  TelemetryResponse,
} from "@sabda/contracts";

const { Pool } = pg;
const app = express();
app.use(express.json({ limit: "16kb" }));

const PORT = Number(process.env.PORT ?? 4001);
const DEFAULT_DEVICE_ID = process.env.DEFAULT_DEVICE_ID ?? "sabda-node-01";
const DEVICE_URL = process.env.DEVICE_SERVICE_URL ?? "http://localhost:4003";
const RELAY_URL = process.env.RELAY_SERVICE_URL ?? "http://localhost:4002";
const ACTIVITY_URL = process.env.ACTIVITY_SERVICE_URL ?? "http://localhost:4004";
const DATABASE_URL =
  process.env.DATABASE_URL ?? "postgres://sabda:sabda_secret@localhost:5432/sabda";

const pool = new Pool({ connectionString: DATABASE_URL });
const lastLamps = new Map<string, string>();
const lastSensorLog = new Map<string, { at: number; temp: number | null; hum: number | null }>();
const lastConnLog = new Map<string, number>();

const wib = () =>
  new Date(Date.now() + 7 * 3600_000).toISOString().replace(/\.\d{3}Z$/, "+07:00");

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS sensor_readings (
      id BIGSERIAL PRIMARY KEY,
      device_id TEXT NOT NULL,
      recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      timestamp_wib TEXT NOT NULL,
      temperature DOUBLE PRECISION,
      humidity DOUBLE PRECISION,
      status TEXT NOT NULL,
      rssi INTEGER NOT NULL,
      uptime_s INTEGER NOT NULL,
      lampu JSONB NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sensor_readings_device_time
      ON sensor_readings (device_id, recorded_at DESC);
  `);
}

async function call<T = unknown>(
  method: "GET" | "POST",
  url: string,
  body?: unknown
): Promise<T | null> {
  try {
    const r = await fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

function mapRow(row: {
  device_id: string;
  timestamp_wib: string;
  temperature: number | null;
  humidity: number | null;
  status: string;
  rssi: number;
  uptime_s: number;
  lampu: Record<LampKey, boolean>;
}): SensorReading {
  return {
    device_id: row.device_id,
    timestamp: row.timestamp_wib,
    temperature: row.temperature !== null ? Number(row.temperature) : null,
    humidity: row.humidity !== null ? Number(row.humidity) : null,
    status: row.status as SensorStatus,
    rssi: Number(row.rssi),
    uptime_s: Number(row.uptime_s),
    lampu: row.lampu,
  };
}

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, service: "telemetry-service", db: "postgres" });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  }
});

// V1 -> backend. Respons membawa perintah tertunda dari dashboard.
app.post("/api/telemetry", async (req, res) => {
  const b = req.body as TelemetryRequest;
  const token = req.header("x-device-token") ?? "";
  if (!b?.device_id || !b.lampu || !b.sensor) {
    return res.status(400).json({ error: "payload tidak lengkap" });
  }

  const v = await call<{ valid: boolean }>("POST", `${DEVICE_URL}/internal/verify`, {
    device_id: b.device_id,
    token,
  });
  if (!v) return res.status(503).json({ error: "device-service tidak tersedia" });
  if (!v.valid) return res.status(401).json({ error: "token tidak valid" });

  const server_time = wib();
  const temp = b.sensor.status === "ok" ? (b.sensor.suhu ?? null) : null;
  const hum = b.sensor.status === "ok" ? (b.sensor.lembap ?? null) : null;

  await pool.query(
    `INSERT INTO sensor_readings
      (device_id, recorded_at, timestamp_wib, temperature, humidity, status, rssi, uptime_s, lampu)
     VALUES ($1, NOW(), $2, $3, $4, $5, $6, $7, $8::jsonb)`,
    [
      b.device_id,
      server_time,
      temp,
      hum,
      b.sensor.status,
      b.rssi,
      b.uptime_s,
      JSON.stringify(b.lampu),
    ]
  );

  void call("POST", `${DEVICE_URL}/internal/seen`, { device_id: b.device_id });
  if (b.ack?.length) {
    await call("POST", `${RELAY_URL}/internal/ack`, {
      device_id: b.device_id,
      ids: b.ack,
    });
  }

  const LAMP_NAMES: Record<string, string> = {
    ruang_tamu: "Ruang Tamu",
    kamar: "Kamar",
    dapur: "Dapur",
  };
  const prevSig = lastLamps.get(b.device_id);
  const sig = JSON.stringify(b.lampu);
  const changed =
    b.event === "perubahan" || (prevSig !== undefined && prevSig !== sig);
  lastLamps.set(b.device_id, sig);

  // Jika status lampu berubah TANPA ack dari dashboard -> perubahan berasal dari Perintah Suara (Xiaozhi MCP)
  if (changed && (!b.ack || b.ack.length === 0) && prevSig) {
    try {
      const prevObj = JSON.parse(prevSig) as Record<string, boolean>;
      for (const key of ["ruang_tamu", "kamar", "dapur"] as const) {
        if (prevObj[key] !== b.lampu[key]) {
          const nyala = Boolean(b.lampu[key]);
          const roomName = LAMP_NAMES[key] ?? key;
          void call("POST", `${RELAY_URL}/internal/voice-record`, {
            device_id: b.device_id,
            lampu: key,
            nyala,
          });
          void call("POST", `${ACTIVITY_URL}/internal/events`, {
            category: "voice",
            title: `Lampu ${roomName} ${nyala ? "dinyalakan" : "dimatikan"} via Perintah Suara (Xiaozhi)`,
            detail: `Perubahan terdeteksi langsung dari ESP32 V1 melalui Xiaozhi MCP.`,
            device_id: b.device_id,
          });
        }
      }
    } catch {
      /* ignore parse error */
    }
  }
  if ((b.event as string) === "baca_suhu") {
    void call("POST", `${ACTIVITY_URL}/internal/events`, {
      category: "voice",
      title: "Cek suhu & kelembapan via Perintah Suara (Xiaozhi)",
      detail:
        temp !== null && hum !== null
          ? `Suhu ${temp} C, Kelembapan ${hum} %RH dibaca dari DHT22 melalui Xiaozhi MCP.`
          : "Permintaan cek suhu diterima via Xiaozhi MCP, namun sensor DHT22 gagal dibaca.",
      device_id: b.device_id,
    });
  }

  if (b.sensor.status === "error") {
    void call("POST", `${ACTIVITY_URL}/internal/events`, {
      category: "sensor",
      title: "DHT22 gagal dibaca",
      detail: `Sensor DHT22 pada ${b.device_id} gagal mengembalikan pembacaan valid.`,
      device_id: b.device_id,
    });
  } else if (temp !== null && hum !== null) {
    const now = Date.now();
    const prevS = lastSensorLog.get(b.device_id);
    const tempDelta = prevS?.temp != null ? Math.abs(temp - prevS.temp) : 999;
    const humDelta = prevS?.hum != null ? Math.abs(hum - prevS.hum) : 999;
    if (!prevS || now - prevS.at >= 5 * 60_000 || tempDelta >= 0.5 || humDelta >= 3) {
      lastSensorLog.set(b.device_id, { at: now, temp, hum });
      void call("POST", `${ACTIVITY_URL}/internal/events`, {
        category: "sensor",
        title: "Data sensor DHT22 diperbarui",
        detail: `Pembacaan live: Suhu ${temp} C, Kelembapan ${hum} %RH, RSSI ${b.rssi} dBm, status sensor ok.`,
        device_id: b.device_id,
      });
    }
  }

  const nowConn = Date.now();
  const prevConnAt = lastConnLog.get(b.device_id) ?? 0;
  if (prevSig === undefined || (b.uptime_s <= 15 && nowConn - prevConnAt >= 30_000)) {
    lastConnLog.set(b.device_id, nowConn);
    void call("POST", `${ACTIVITY_URL}/internal/events`, {
      category: "connection",
      title: "ESP32 V1 terhubung ke backend",
      detail: `Perangkat ${b.device_id} online melalui Wi-Fi (RSSI ${b.rssi} dBm, uptime ${b.uptime_s} dtk).`,
      device_id: b.device_id,
    });
  }

  const pend = await call<{ perintah: TelemetryResponse["perintah"] }>(
    "GET",
    `${RELAY_URL}/internal/pending/${b.device_id}`
  );
  const body: TelemetryResponse = {
    server_time,
    perintah: pend?.perintah ?? [],
  };
  res.json(body);
});

app.get("/api/telemetry/latest", async (req, res) => {
  const id = String(req.query.device_id ?? DEFAULT_DEVICE_ID);
  const result = await pool.query(
    `SELECT device_id, recorded_at, timestamp_wib, temperature, humidity, status, rssi, uptime_s, lampu
     FROM sensor_readings
     WHERE device_id = $1
     ORDER BY recorded_at DESC
     LIMIT 1`,
    [id]
  );
  if (result.rows.length === 0) {
    return res.status(404).json({
      device_id: id,
      status: "disconnected" satisfies SensorStatus,
      error: "belum ada data",
    });
  }
  const row = result.rows[0];
  const age = Date.now() - new Date(row.recorded_at).getTime();
  const status: SensorStatus = age > DISCONNECT_AFTER_MS ? "disconnected" : row.status;
  res.json({ ...mapRow(row), status, age_ms: age });
});

const RANGE_INTERVALS: Record<string, string> = {
  "1h": "1 hour",
  "6h": "6 hours",
  "24h": "24 hours",
  "7d": "7 days",
};

app.get("/api/telemetry/history", async (req, res) => {
  const id = String(req.query.device_id ?? DEFAULT_DEVICE_ID);
  const interval = RANGE_INTERVALS[String(req.query.range ?? "24h")] ?? "24 hours";
  const limit = Math.min(Number(req.query.limit ?? 2000), 5000);
  const result = await pool.query(
    `SELECT device_id, timestamp_wib, temperature, humidity, status, rssi, uptime_s, lampu
     FROM (
       SELECT device_id, recorded_at, timestamp_wib, temperature, humidity, status, rssi, uptime_s, lampu
       FROM sensor_readings
       WHERE device_id = $1 AND recorded_at >= NOW() - ($2::interval)
       ORDER BY recorded_at DESC
       LIMIT $3
     ) sub
     ORDER BY recorded_at ASC`,
    [id, interval, limit]
  );
  res.json(result.rows.map(mapRow));
});

initDb()
  .then(() => {
    void call("POST", `${ACTIVITY_URL}/internal/events`, {
      category: "system",
      title: "Backend telemetri SABDA aktif",
      detail: "Layanan PostgreSQL, Gateway, dan Microservices siap menerima data live.",
      device_id: DEFAULT_DEVICE_ID,
    });
    app.listen(PORT, () =>
      console.log(`[telemetry-service] :${PORT} (PostgreSQL)`)
    );
  })
  .catch((err) => {
    console.error("[telemetry-service] gagal init DB:", err);
    process.exit(1);
  });
