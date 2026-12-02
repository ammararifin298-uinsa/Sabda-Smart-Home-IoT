import crypto from "node:crypto";
import express from "express";
import pg from "pg";
import type { Device } from "@sabda/contracts";

const { Pool } = pg;
const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "128kb" }));

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

const DUMMY_PASSWORD_HASH = hashPassword("sabda-timing-shield-never-matches");

function verifyPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

const PORT = Number(process.env.PORT ?? 4003);
const DEFAULT_DEVICE_ID = process.env.DEFAULT_DEVICE_ID ?? "sabda-node-01";
const DEV_DEVICE_TOKEN =
  process.env.DEV_DEVICE_TOKEN ?? "ganti-dengan-token-acak-panjang";
const DATABASE_URL =
  process.env.DATABASE_URL ?? "postgres://sabda:sabda_secret@localhost:5432/sabda";

const pool = new Pool({ connectionString: DATABASE_URL });

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS devices (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      role TEXT NOT NULL,
      reports_telemetry BOOLEAN NOT NULL DEFAULT FALSE,
      firmware TEXT,
      capabilities JSONB NOT NULL DEFAULT '[]'::jsonb,
      last_seen TIMESTAMPTZ,
      token TEXT
    );
  `);

  // Seed / sinkronkan 2 perangkat arsitektur aktual SABDA
  await pool.query(
    `INSERT INTO devices (id, name, type, role, reports_telemetry, firmware, capabilities, token)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)
     ON CONFLICT (id) DO UPDATE SET token = EXCLUDED.token, capabilities = EXCLUDED.capabilities`,
    [
      DEFAULT_DEVICE_ID,
      "ESP32 V1",
      "ESP32",
      "IoT Node (3 lampu LED + DHT22)",
      true,
      null,
      JSON.stringify([
        "Lampu LED Ruang Tamu (GPIO 23)",
        "Lampu LED Kamar (GPIO 4)",
        "Lampu LED Dapur (GPIO 19)",
        "Sensor DHT22 (GPIO 27)",
        "Telemetri HTTP POST 5 detik",
      ]),
      DEV_DEVICE_TOKEN,
    ]
  );

  await pool.query(
    `INSERT INTO devices (id, name, type, role, reports_telemetry, firmware, capabilities, token)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, NULL)
     ON CONFLICT (id) DO NOTHING`,
    [
      "sabda-s3",
      "SABDA ESP32-S3",
      "ESP32-S3",
      "Main Voice Assistant (firmware Xiaozhi bawaan)",
      false,
      null,
      JSON.stringify([
        "Mikrofon dan Speaker",
        "Layar OLED",
        "Perintah suara set_lampu dan baca_suhu",
        "Terhubung ke ESP32 V1 melalui MCP",
      ]),
    ]
  );

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'family',
      relation TEXT NOT NULL DEFAULT 'Anggota Keluarga',
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const defaultUsers = [
    {
      email: "ayah@sabda.id",
      name: "Hendra Wijaya",
      role: "admin",
      relation: "Suami (Admin Rumah)",
      password: process.env.DEFAULT_AYAH_PASSWORD ?? "ayah123",
    },
    {
      email: "ibu@sabda.id",
      name: "Nadia Kusuma",
      role: "family",
      relation: "Istri",
      password: process.env.DEFAULT_IBU_PASSWORD ?? "ibu123",
    },
  ];

  await pool.query(
    `DELETE FROM users WHERE email IN ('admin@sabda.id', 'anak@sabda.id', 'suami@sabda.id', 'istri@sabda.id')`
  );

  for (const u of defaultUsers) {
    await pool.query(
      `INSERT INTO users (email, name, role, relation, password_hash)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO UPDATE
         SET name = EXCLUDED.name,
             role = EXCLUDED.role,
             relation = EXCLUDED.relation,
             password_hash = EXCLUDED.password_hash`,
      [u.email, u.name, u.role, u.relation, hashPassword(u.password)]
    );
  }
}

function mapDevice(row: {
  id: string;
  name: string;
  type: string;
  role: string;
  reports_telemetry: boolean;
  firmware: string | null;
  capabilities: string[];
  last_seen: Date | string | null;
}): Device {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    role: row.role,
    reportsTelemetry: Boolean(row.reports_telemetry),
    firmware: row.firmware,
    capabilities: Array.isArray(row.capabilities) ? row.capabilities : [],
    lastSeen:
      row.last_seen instanceof Date
        ? row.last_seen.toISOString()
        : row.last_seen,
  };
}

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, service: "device-service", db: "postgres" });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  }
});

app.get("/api/devices", async (_req, res) => {
  const r = await pool.query(
    `SELECT id, name, type, role, reports_telemetry, firmware, capabilities, last_seen
     FROM devices
     ORDER BY reports_telemetry DESC, id ASC`
  );
  res.json(r.rows.map(mapDevice));
});

app.get("/api/devices/:id", async (req, res) => {
  const r = await pool.query(
    `SELECT id, name, type, role, reports_telemetry, firmware, capabilities, last_seen
     FROM devices WHERE id = $1`,
    [req.params.id]
  );
  if (r.rows.length === 0) {
    return res.status(404).json({ error: "device tidak ditemukan" });
  }
  res.json(mapDevice(r.rows[0]));
});

app.post("/internal/verify", async (req, res) => {
  const { device_id, token } = req.body ?? {};
  if (!device_id || !token) return res.json({ valid: false });
  const r = await pool.query(`SELECT token FROM devices WHERE id = $1`, [
    device_id,
  ]);
  const stored = r.rows[0]?.token;
  res.json({ valid: Boolean(stored && stored === token) });
});

app.post("/internal/seen", async (req, res) => {
  const device_id = req.body?.device_id;
  if (!device_id) return res.json({ ok: false });
  const r = await pool.query(
    `UPDATE devices SET last_seen = NOW() WHERE id = $1`,
    [device_id]
  );
  res.json({ ok: (r.rowCount ?? 0) > 0 });
});

app.post("/api/auth/login", async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");
  if (!email || !password) {
    return res.status(400).json({ error: "Email dan kata sandi wajib diisi." });
  }
  const r = await pool.query(
    `SELECT id, email, name, role, relation, password_hash, created_at
     FROM users WHERE LOWER(email) = $1 LIMIT 1`,
    [email]
  );
  const row = r.rows[0];
  const valid = row
    ? verifyPassword(password, row.password_hash)
    : verifyPassword(password, DUMMY_PASSWORD_HASH) && false;
  if (!row || !valid) {
    return res.status(401).json({ error: "Email atau kata sandi tidak cocok." });
  }
  res.json({
    user: {
      id: Number(row.id),
      email: row.email,
      name: row.name,
      role: row.role,
      relation: row.relation,
    },
  });
});

app.get("/api/auth/users", async (_req, res) => {
  const r = await pool.query(
    `SELECT id, email, name, role, relation, created_at
     FROM users ORDER BY CASE WHEN role = 'admin' THEN 0 ELSE 1 END, id ASC`
  );
  res.json({
    users: r.rows.map((row) => ({
      id: Number(row.id),
      email: row.email,
      name: row.name,
      role: row.role,
      relation: row.relation,
      created_at:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : String(row.created_at),
    })),
  });
});

app.post("/api/auth/users", async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const name = String(req.body?.name ?? "").trim();
  const relation = String(req.body?.relation ?? "Anggota Keluarga").trim();
  const role = req.body?.role === "admin" ? "admin" : "family";
  const password = String(req.body?.password ?? "");
  if (!email || !name || password.length < 4) {
    return res
      .status(400)
      .json({ error: "Nama, email, dan kata sandi minimal 4 karakter wajib diisi." });
  }
  try {
    const r = await pool.query(
      `INSERT INTO users (email, name, role, relation, password_hash)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, name, role, relation, created_at`,
      [email, name, role, relation, hashPassword(password)]
    );
    const row = r.rows[0];
    res.status(201).json({
      user: {
        id: Number(row.id),
        email: row.email,
        name: row.name,
        role: row.role,
        relation: row.relation,
        created_at:
          row.created_at instanceof Date
            ? row.created_at.toISOString()
            : String(row.created_at),
      },
    });
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "23505") {
      return res.status(409).json({ error: "Email sudah terdaftar." });
    }
    res.status(500).json({ error: "Gagal menambahkan akun." });
  }
});

app.delete("/api/auth/users/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    return res.status(400).json({ error: "ID pengguna tidak valid." });
  }
  const check = await pool.query(`SELECT email FROM users WHERE id = $1`, [id]);
  if (check.rows.length === 0) {
    return res.status(404).json({ error: "Pengguna tidak ditemukan." });
  }
  if (check.rows[0].email === "ayah@sabda.id") {
    return res.status(403).json({ error: "Akun Admin utama tidak dapat dihapus." });
  }
  await pool.query(`DELETE FROM users WHERE id = $1`, [id]);
  res.json({ ok: true });
});

app.post("/api/auth/password", async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const currentPassword = String(req.body?.currentPassword ?? "");
  const newPassword = String(req.body?.newPassword ?? "");

  if (!email || !currentPassword || !newPassword) {
    return res
      .status(400)
      .json({ error: "Kata sandi saat ini dan kata sandi baru wajib diisi." });
  }
  if (newPassword.length < 6) {
    return res
      .status(400)
      .json({ error: "Kata sandi baru minimal 6 karakter." });
  }

  const r = await pool.query(
    `SELECT id, password_hash FROM users WHERE LOWER(email) = $1 LIMIT 1`,
    [email]
  );
  const row = r.rows[0];
  if (!row || !verifyPassword(currentPassword, row.password_hash)) {
    return res
      .status(401)
      .json({ error: "Kata sandi saat ini tidak cocok." });
  }

  await pool.query(`UPDATE users SET password_hash = $1 WHERE id = $2`, [
    hashPassword(newPassword),
    row.id,
  ]);
  res.json({ ok: true, mode: "postgres" });
});

initDb()
  .then(() => {
    app.listen(PORT, () =>
      console.log(`[device-service] :${PORT} (PostgreSQL)`)
    );
  })
  .catch((err) => {
    console.error("[device-service] gagal init DB:", err);
    process.exit(1);
  });
