/**
 * Tipe bersama SABDA untuk frontend (apps/web).
 *
 * Sumber kontrak utama: packages/contracts/src/index.ts
 * Disalin lokal ke apps/web/types agar build Docker mandiri (context: ./apps/web)
 * dan Next.js TypeScript strict berjalan tanpa mengubah packages/contracts/.
 */

export type LampKey = "ruang_tamu" | "kamar" | "dapur";
export const LAMP_KEYS: LampKey[] = ["ruang_tamu", "kamar", "dapur"];

export type SensorStatus = "ok" | "error" | "disconnected";
export type CommandState = "pending" | "acked" | "failed";
export type CommandSource = "dashboard" | "voice";
export type ActivityCategory =
  | "sensor"
  | "lamp"
  | "voice"
  | "connection"
  | "system";

export interface TelemetryRequest {
  device_id: string;
  rssi: number;
  uptime_s: number;
  event: "periodik" | "perubahan";
  sensor: { status: "ok" | "error"; suhu?: number; lembap?: number };
  lampu: Record<LampKey, boolean>;
  ack?: number[];
}

export interface PendingCommand {
  id: number;
  lampu: LampKey;
  nyala: boolean;
}

export interface TelemetryResponse {
  server_time: string;
  perintah: PendingCommand[];
}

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

export const DISCONNECT_AFTER_MS = 30_000;

/* -------------------------------------------------------------------------- */
/* Frontend-specific view & simulation types                                  */
/* -------------------------------------------------------------------------- */

export interface SimulatedPayload<T> {
  isSimulated: true;
  data: T;
  updatedAt: string;
}

export type SensorRange = "1h" | "6h" | "24h" | "7d" | "30d";

export type LampStateMap = Record<LampKey, boolean>;

export interface RoomInfo {
  key: LampKey;
  label: string;
  subtitle: string;
  relayChannel: string;
  iconName: "sofa" | "bed" | "utensils";
}

export interface ChatMessage {
  id: string;
  sender: "user" | "sabda";
  text: string;
  timestamp: string;
  actionBadge?: string;
  isSimulated: true;
}

export interface AssistantSession {
  sessionId: string;
  deviceName: string;
  startedAt: string;
  serviceStatus: "active" | "standby";
  isSimulated: true;
}

export interface DeviceExtended extends Device {
  connectionStatus: "online" | "standby" | "offline";
  notes: string;
  connectivity: string;
  isSimulated: true;
}

export type DataSourceMode = "live" | "demo";

export interface AppSettings {
  dataSourceMode: DataSourceMode;
  simulateCommandFailure: boolean;
  pollingIntervalMs: number;
  temperatureUnit: "C" | "F";
  notifyLampChanges: boolean;
  notifySensorAlert: boolean;
  notifyDeviceConnection: boolean;
  compactDensity: boolean;
  profileName: string;
  profileRole: string;
  profileEmail: string;
  s3IpAddress: string;
}
