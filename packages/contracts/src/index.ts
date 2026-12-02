/**
 * Kontrak bersama SABDA. Status: USULAN (belum disepakati dengan firmware).
 * Sumber: "Jawaban Teknis Integrasi Sabda" (27 Nov 2026).
 * Penting: yang mengirim telemetri adalah ESP32 V1, BUKAN ESP32-S3 (firmware Xiaozhi bawaan).
 */

export type LampKey = "ruang_tamu" | "kamar" | "dapur";
export const LAMP_KEYS: LampKey[] = ["ruang_tamu", "kamar", "dapur"];

export type SensorStatus = "ok" | "error" | "disconnected";
export type CommandState = "pending" | "acked" | "failed";
export type CommandSource = "dashboard" | "voice";
export type ActivityCategory = "sensor" | "lamp" | "voice" | "connection" | "system";

/** V1 -> backend: POST /api/telemetry, header X-Device-Token */
export interface TelemetryRequest {
  device_id: string;
  rssi: number;
  uptime_s: number;
  /** periodik = tiap 5 detik, perubahan = segera saat status lampu berubah */
  event: "periodik" | "perubahan";
  sensor: { status: "ok" | "error"; suhu?: number; lembap?: number };
  lampu: Record<LampKey, boolean>;
  /** ID perintah yang sudah dieksekusi, dikirim di telemetri berikutnya */
  ack?: number[];
}

export interface PendingCommand {
  /** ID unik dari backend, dipakai V1 untuk konfirmasi dan mencegah eksekusi ganda */
  id: number;
  lampu: LampKey;
  nyala: boolean;
}

/** backend -> V1 */
export interface TelemetryResponse {
  /** Timestamp dari server (V1 belum memakai NTP), ISO 8601 +07:00 */
  server_time: string;
  perintah: PendingCommand[];
}

/** dashboard -> backend: POST /api/relay */
export interface RelayRequest {
  lampu: LampKey | "semua";
  nyala: boolean;
  source?: CommandSource;
}

export interface LampCommand {
  id: number;
  device_id: string;
  lampu: LampKey;
  nyala: boolean;
  source: CommandSource;
  state: CommandState;
  created_at: string;
  acked_at?: string;
}

export interface SensorReading {
  device_id: string;
  timestamp: string;
  temperature: number | null;
  humidity: number | null;
  status: SensorStatus;
  rssi: number;
  uptime_s: number;
  lampu: Record<LampKey, boolean>;
}

export interface Device {
  id: string;
  name: string;
  type: string;
  role: string;
  /** false untuk ESP32-S3 (firmware Xiaozhi bawaan) */
  reportsTelemetry: boolean;
  /** null = belum tercatat. Jangan mengarang. */
  firmware: string | null;
  capabilities: string[];
  lastSeen: string | null;
}

export interface ActivityEvent {
  id: string;
  category: ActivityCategory;
  title: string;
  detail?: string;
  timestamp: string;
  device_id?: string;
}

/** Ambang: backend menandai disconnected bila telemetri berhenti lebih dari 30 detik */
export const DISCONNECT_AFTER_MS = 30_000;
