import axios from "axios";
import type {
  ActivityEvent,
  CommandSource,
  Device,
  DeviceExtended,
  LampCommand,
  LampKey,
  LampStateMap,
  SensorRange,
  SensorReading,
  SimulatedPayload,
} from "@/types/sabda";
import { INITIAL_LAMP_STATES } from "@/data/lamps-config";
import { generateSensorHistory } from "@/data/demo-sensors";
import { createInitialActivities } from "@/data/demo-activities";
import { getMockDevices } from "@/data/demo-devices";
import { toWibIsoString } from "@/lib/time";

/**
 * HTTP client memakai same-origin `/api/*` yang di-proxy oleh Next.js
 * ke gateway SABDA (`INTERNAL_API_URL=http://gateway:4000` di Docker).
 * Dengan proxy ini, cukup 1 link Cloudflare Tunnel tanpa masalah CORS.
 */
export const sabdaHttpClient = axios.create({
  baseURL: "",
  timeout: 6000,
});

/* -------------------------------------------------------------------------- */
/* Live Gateway API calls (ESP32 V1 <-> Gateway :4000 <-> Dashboard)          */
/* -------------------------------------------------------------------------- */

export async function fetchLiveTelemetryLatest(): Promise<SensorReading | null> {
  try {
    const res = await sabdaHttpClient.get<SensorReading>("/api/telemetry/latest");
    return res.data;
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function fetchLiveTelemetryHistory(
  range: SensorRange = "24h"
): Promise<SensorReading[]> {
  const res = await sabdaHttpClient.get<SensorReading[]>("/api/telemetry/history", {
    params: { range },
  });
  return Array.isArray(res.data) ? res.data : [];
}

export async function fetchLiveCommands(): Promise<LampCommand[]> {
  const res = await sabdaHttpClient.get<LampCommand[]>("/api/relay/commands");
  return Array.isArray(res.data) ? res.data : [];
}

export async function fetchLiveActivities(limit = 50): Promise<ActivityEvent[]> {
  const res = await sabdaHttpClient.get<ActivityEvent[]>("/api/activity", {
    params: { limit },
  });
  return Array.isArray(res.data) ? res.data : [];
}

export async function fetchLiveDevices(): Promise<DeviceExtended[]> {
  const res = await sabdaHttpClient.get<Device[]>("/api/devices");
  const raw = Array.isArray(res.data) ? res.data : [];
  return raw.map((dev) => {
    const isNode = dev.reportsTelemetry;
    const lastSeenMs = dev.lastSeen ? new Date(dev.lastSeen).getTime() : 0;
    const isOnline = isNode && lastSeenMs > 0 && Date.now() - lastSeenMs <= 30_000;
    return {
      ...dev,
      connectionStatus: isNode ? (isOnline ? "online" : "offline") : "standby",
      connectivity: isNode
        ? "Wi-Fi HTTP POST ke Gateway :4000 (Live)"
        : "Cloud Xiaozhi melalui MCP / WebSocket",
      notes: isNode
        ? "Sumber data utama sensor DHT22 dan status aktual 3 lampu untuk dashboard SABDA."
        : "Perangkat ini memakai firmware Xiaozhi bawaan dan TIDAK mengirim telemetri langsung ke backend dashboard.",
      isSimulated: true,
    };
  });
}

export async function postLiveRelayCommand(params: {
  lampu: LampKey | "semua";
  nyala: boolean;
  source?: CommandSource;
  actor?: string;
}): Promise<LampCommand[]> {
  const res = await sabdaHttpClient.post<{ commands: LampCommand[] }>("/api/relay", {
    lampu: params.lampu,
    nyala: params.nyala,
    source: params.source ?? "dashboard",
    actor: params.actor,
  });
  return Array.isArray(res.data?.commands) ? res.data.commands : [];
}

/* -------------------------------------------------------------------------- */
/* Mock fallback functions (dipakai saat mode simulasi / offline)             */
/* -------------------------------------------------------------------------- */

export async function getLampStates(): Promise<SimulatedPayload<LampStateMap>> {
  return {
    ...INITIAL_LAMP_STATES,
    updatedAt: toWibIsoString(),
  };
}

export async function getSensorLatest(
  currentLamps?: LampStateMap
): Promise<SimulatedPayload<SensorReading>> {
  const history = generateSensorHistory("1h", currentLamps);
  const latest = history.data[history.data.length - 1];
  return {
    isSimulated: true,
    updatedAt: toWibIsoString(),
    data: latest,
  };
}

export async function getSensorHistory(
  range: SensorRange,
  currentLamps?: LampStateMap
): Promise<SimulatedPayload<SensorReading[]>> {
  return generateSensorHistory(range, currentLamps);
}

export async function getActivities(): Promise<SimulatedPayload<ActivityEvent[]>> {
  return createInitialActivities();
}

export async function getDevices(): Promise<SimulatedPayload<DeviceExtended[]>> {
  return getMockDevices();
}

export async function sendLampCommand(params: {
  id: number;
  lampu: LampKey;
  nyala: boolean;
  source?: CommandSource;
}): Promise<SimulatedPayload<LampCommand>> {
  const now = toWibIsoString();
  return {
    isSimulated: true,
    updatedAt: now,
    data: {
      id: params.id,
      device_id: "sabda-node-01",
      lampu: params.lampu,
      nyala: params.nyala,
      source: params.source ?? "dashboard",
      state: "pending",
      created_at: now,
    },
  };
}
