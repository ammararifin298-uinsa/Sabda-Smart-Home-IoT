-- SABDA PostgreSQL Initial Schema
-- Persistent storage for telemetry, relay commands, devices, and activity logs.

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

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'family',
  relation TEXT NOT NULL DEFAULT 'Anggota Keluarga',
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
