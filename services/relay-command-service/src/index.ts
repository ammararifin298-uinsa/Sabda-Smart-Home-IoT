import express from "express";
import pg from "pg";
import { LAMP_KEYS } from "@sabda/contracts";
import type { LampCommand, LampKey, RelayRequest } from "@sabda/contracts";

const { Pool } = pg;
const app = express();
app.use(express.json());

const PORT = Number(process.env.PORT ?? 4002);
const DEFAULT_DEVICE_ID = process.env.DEFAULT_DEVICE_ID ?? "sabda-node-01";
const ACTIVITY_URL = process.env.ACTIVITY_SERVICE_URL ?? "http://localhost:4004";
const DATABASE_URL =
  process.env.DATABASE_URL ?? "postgres://sabda:sabda_secret@localhost:5432/sabda";

const pool = new Pool({ connectionString: DATABASE_URL });

const wib = () =>
  new Date(Date.now() + 7 * 3600_000).toISOString().replace(/\.\d{3}Z$/, "+07:00");

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS lamp_commands (
      id SERIAL PRIMARY KEY,
      device_id TEXT NOT NULL,
      lampu TEXT NOT NULL,
      nyala BOOLEAN NOT NULL,
      source TEXT NOT NULL DEFAULT 'dashboard',
      state TEXT NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      acked_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_lamp_commands_device_state
      ON lamp_commands (device_id, state, id);
  `);
}

async function expireStaleCommands() {
  await pool.query(
    `UPDATE lamp_commands
     SET state = 'failed'
     WHERE state = 'pending' AND created_at < NOW() - INTERVAL '60 seconds'`
  );
}

function mapCommand(row: {
  id: number;
  device_id: string;
  lampu: string;
  nyala: boolean;
  source: string;
  state: string;
  created_at: Date | string;
  acked_at: string | null;
}): LampCommand {
  return {
    id: Number(row.id),
    device_id: row.device_id,
    lampu: row.lampu as LampKey,
    nyala: Boolean(row.nyala),
    source: row.source as LampCommand["source"],
    state: row.state as LampCommand["state"],
    created_at:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
    acked_at: row.acked_at ?? undefined,
  };
}

async function logActivity(title: string, detail?: string) {
  try {
    await fetch(`${ACTIVITY_URL}/internal/events`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        category: "lamp",
        title,
        detail,
        device_id: DEFAULT_DEVICE_ID,
      }),
    });
  } catch {
    /* activity-service boleh mati, jangan gagalkan perintah */
  }
}

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, service: "relay-command-service", db: "postgres" });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  }
});

// Dashboard mengantre perintah. "semua" dipecah jadi 3 perintah agar firmware sederhana.
app.post("/api/relay", async (req, res) => {
  const body = req.body as RelayRequest & { actor?: string };
  const validTarget =
    body?.lampu === "semua" || LAMP_KEYS.includes(body?.lampu as LampKey);
  if (!validTarget || typeof body.nyala !== "boolean") {
    return res.status(400).json({
      error: "lampu (ruang_tamu|kamar|dapur|semua) dan nyala (boolean) wajib",
    });
  }

  const targets: LampKey[] =
    body.lampu === "semua" ? [...LAMP_KEYS] : [body.lampu as LampKey];
  const created: LampCommand[] = [];

  for (const lampu of targets) {
    const r = await pool.query(
      `INSERT INTO lamp_commands (device_id, lampu, nyala, source, state)
       VALUES ($1, $2, $3, $4, 'pending')
       RETURNING id, device_id, lampu, nyala, source, state, created_at, acked_at`,
      [DEFAULT_DEVICE_ID, lampu, body.nyala, body.source ?? "dashboard"]
    );
    created.push(mapCommand(r.rows[0]));
  }

  const actorSuffix = body.actor ? ` oleh ${body.actor}` : "";
  await logActivity(
    `Lampu ${body.lampu} ${body.nyala ? "ON" : "OFF"}${actorSuffix}`,
    `Perintah dari ${body.source ?? "dashboard"}${actorSuffix} diantre untuk ESP32 V1.`
  );
  res.status(201).json({ commands: created });
});

app.get("/api/relay/commands", async (req, res) => {
  await expireStaleCommands();
  const limit = Math.min(Number(req.query.limit ?? 50), 200);
  const r = await pool.query(
    `SELECT id, device_id, lampu, nyala, source, state, created_at, acked_at
     FROM lamp_commands
     ORDER BY id DESC
     LIMIT $1`,
    [limit]
  );
  res.json(r.rows.map(mapCommand));
});

app.get("/internal/pending/:deviceId", async (req, res) => {
  await expireStaleCommands();
  const r = await pool.query(
    `SELECT id, lampu, nyala
     FROM lamp_commands
     WHERE device_id = $1 AND state = 'pending'
     ORDER BY id ASC`,
    [req.params.deviceId]
  );
  const perintah = r.rows.map((row) => ({
    id: Number(row.id),
    lampu: row.lampu as LampKey,
    nyala: Boolean(row.nyala),
  }));
  res.json({ perintah });
});

app.post("/internal/ack", async (req, res) => {
  const { device_id, ids } = req.body ?? {};
  if (!device_id || !Array.isArray(ids) || ids.length === 0) {
    return res.json({ acked: 0 });
  }
  const numericIds = ids.map(Number).filter((n) => Number.isFinite(n));
  if (numericIds.length === 0) return res.json({ acked: 0 });

  const r = await pool.query(
    `UPDATE lamp_commands
     SET state = 'acked', acked_at = $1
     WHERE device_id = $2 AND state = 'pending' AND id = ANY($3::int[])`,
    [wib(), device_id, numericIds]
  );
  res.json({ acked: r.rowCount ?? 0 });
});

// Mencatat perubahan lampu yang berasal langsung dari Perintah Suara (Xiaozhi MCP)
app.post("/internal/voice-record", async (req, res) => {
  const { device_id, lampu, nyala } = req.body ?? {};
  if (
    !device_id ||
    !LAMP_KEYS.includes(lampu as LampKey) ||
    typeof nyala !== "boolean"
  ) {
    return res.status(400).json({ error: "payload tidak valid" });
  }
  const r = await pool.query(
    `INSERT INTO lamp_commands (device_id, lampu, nyala, source, state, acked_at)
     VALUES ($1, $2, $3, 'voice', 'acked', $4)
     RETURNING id, device_id, lampu, nyala, source, state, created_at, acked_at`,
    [device_id, lampu, nyala, wib()]
  );
  res.status(201).json({ command: mapCommand(r.rows[0]) });
});

initDb()
  .then(() => {
    app.listen(PORT, () =>
      console.log(`[relay-command-service] :${PORT} (PostgreSQL)`)
    );
  })
  .catch((err) => {
    console.error("[relay-command-service] gagal init DB:", err);
    process.exit(1);
  });
