import type {
  LampCommand,
  LampKey,
  LampStateMap,
  RoomInfo,
  SimulatedPayload,
} from "@/types/sabda";
import { toWibIsoString } from "@/lib/time";

export const ROOM_METADATA: RoomInfo[] = [
  {
    key: "kamar",
    label: "Kamar",
    subtitle: "Lampu utama kamar tidur",
    relayChannel: "GPIO 4 (LED Hijau, ESP32 V1)",
    iconName: "bed",
  },
  {
    key: "dapur",
    label: "Dapur",
    subtitle: "Lampu area dapur dan meja makan",
    relayChannel: "GPIO 19 (LED Kuning, ESP32 V1)",
    iconName: "utensils",
  },
  {
    key: "ruang_tamu",
    label: "Ruang Tamu",
    subtitle: "Lampu utama ruang keluarga",
    relayChannel: "GPIO 23 (LED Merah, ESP32 V1)",
    iconName: "sofa",
  },
];

export const LAMP_LABELS: Record<LampKey, string> = {
  ruang_tamu: "Ruang Tamu",
  kamar: "Kamar",
  dapur: "Dapur",
};

export const INITIAL_LAMP_STATES: SimulatedPayload<LampStateMap> = {
  isSimulated: true,
  updatedAt: toWibIsoString(),
  data: {
    ruang_tamu: true,
    kamar: true,
    dapur: false,
  },
};

export function createInitialLampCommands(): SimulatedPayload<LampCommand[]> {
  const now = Date.now();
  return {
    isSimulated: true,
    updatedAt: toWibIsoString(new Date(now)),
    data: [
      {
        id: 105,
        device_id: "sabda-node-01",
        lampu: "ruang_tamu",
        nyala: true,
        source: "voice",
        state: "acked",
        created_at: toWibIsoString(new Date(now - 3 * 60_000)),
        acked_at: toWibIsoString(new Date(now - 3 * 60_000 + 1_400)),
      },
      {
        id: 104,
        device_id: "sabda-node-01",
        lampu: "dapur",
        nyala: false,
        source: "dashboard",
        state: "acked",
        created_at: toWibIsoString(new Date(now - 10 * 60_000)),
        acked_at: toWibIsoString(new Date(now - 10 * 60_000 + 1_500)),
      },
      {
        id: 103,
        device_id: "sabda-node-01",
        lampu: "kamar",
        nyala: true,
        source: "voice",
        state: "acked",
        created_at: toWibIsoString(new Date(now - 18 * 60_000)),
        acked_at: toWibIsoString(new Date(now - 18 * 60_000 + 1_200)),
      },
      {
        id: 102,
        device_id: "sabda-node-01",
        lampu: "dapur",
        nyala: true,
        source: "dashboard",
        state: "acked",
        created_at: toWibIsoString(new Date(now - 42 * 60_000)),
        acked_at: toWibIsoString(new Date(now - 42 * 60_000 + 1_600)),
      },
      {
        id: 101,
        device_id: "sabda-node-01",
        lampu: "ruang_tamu",
        nyala: false,
        source: "dashboard",
        state: "acked",
        created_at: toWibIsoString(new Date(now - 95 * 60_000)),
        acked_at: toWibIsoString(new Date(now - 95 * 60_000 + 1_500)),
      },
    ],
  };
}
