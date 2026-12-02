import express from "express";
import pg from "pg";
import type { ActivityCategory, ActivityEvent } from "@sabda/contracts";

const { Pool } = pg;
const app = express();
app.use(express.json());

const PORT = Number(process.env.PORT ?? 4004);
const DATABASE_URL =
  process.env.DATABASE_URL ?? "postgres://sabda:sabda_secret@localhost:5432/sabda";

const pool = new Pool({ connectionString: DATABASE_URL });

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS activity_events (
      id SERIAL PRIMARY KEY,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      detail TEXT,
      device_id TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_activity_events_created_at
      ON activity_events (created_at DESC);
  `);
}

function mapEvent(row: {
  id: number;
  category: string;
  title: string;
  detail: string | null;
  device_id: string | null;
  created_at: Date | string;
}): ActivityEvent {
  return {
    id: `act_${row.id}`,
    category: row.category as ActivityCategory,
    title: row.title,
    detail: row.detail ?? undefined,
    device_id: row.device_id ?? undefined,
    timestamp:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, service: "activity-service", db: "postgres" });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  }
});

app.post("/internal/events", async (req, res) => {
  const { category, title, detail, device_id } = req.body ?? {};
  if (!category || !title) {
    return res.status(400).json({ error: "category dan title wajib" });
  }
  const r = await pool.query(
    `INSERT INTO activity_events (category, title, detail, device_id)
     VALUES ($1, $2, $3, $4)
     RETURNING id, category, title, detail, device_id, created_at`,
    [category, title, detail ?? null, device_id ?? null]
  );
  res.status(201).json(mapEvent(r.rows[0]));
});

app.get("/api/activity", async (req, res) => {
  const { category, q, limit } = req.query as Record<string, string | undefined>;
  const maxRows = Math.min(Number(limit ?? 100), 500);

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (category) {
    params.push(category);
    conditions.push(`category = $${params.length}`);
  }
  if (q) {
    params.push(`%${q}%`);
    conditions.push(`(title ILIKE $${params.length} OR COALESCE(detail, '') ILIKE $${params.length})`);
  }

  params.push(maxRows);
  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const r = await pool.query(
    `SELECT id, category, title, detail, device_id, created_at
     FROM activity_events
     ${where}
     ORDER BY created_at DESC
     LIMIT $${params.length}`,
    params
  );
  res.json(r.rows.map(mapEvent));
});

initDb()
  .then(() => {
    app.listen(PORT, () =>
      console.log(`[activity-service] :${PORT} (PostgreSQL)`)
    );
  })
  .catch((err) => {
    console.error("[activity-service] gagal init DB:", err);
    process.exit(1);
  });
