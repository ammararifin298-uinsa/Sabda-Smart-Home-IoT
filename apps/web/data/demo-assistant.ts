import type {
  AssistantSession,
  ChatMessage,
  LampKey,
  SimulatedPayload,
} from "@/types/sabda";
import { toWibIsoString } from "@/lib/time";

export interface PromptSuggestion {
  id: string;
  label: string;
  actionType: "lamp" | "temperature";
  lamp?: LampKey;
  nyala?: boolean;
}

export const PROMPT_SUGGESTIONS: PromptSuggestion[] = [
  {
    id: "sug-1",
    label: "Nyalakan lampu kamar",
    actionType: "lamp",
    lamp: "kamar",
    nyala: true,
  },
  {
    id: "sug-2",
    label: "Matikan lampu dapur",
    actionType: "lamp",
    lamp: "dapur",
    nyala: false,
  },
  {
    id: "sug-3",
    label: "Nyalakan lampu dapur",
    actionType: "lamp",
    lamp: "dapur",
    nyala: true,
  },
  {
    id: "sug-4",
    label: "Berapa suhu ruangan?",
    actionType: "temperature",
  },
];

export function createInitialChatMessages(): SimulatedPayload<ChatMessage[]> {
  const now = Date.now();
  return {
    isSimulated: true,
    updatedAt: toWibIsoString(new Date(now)),
    data: [
      {
        id: "msg-1",
        sender: "sabda",
        text: "Hai, saya SABDA. Ada yang bisa saya bantu untuk mengontrol lampu atau mengecek suhu ruangan?",
        timestamp: toWibIsoString(new Date(now - 20 * 60_000)),
        isSimulated: true,
      },
      {
        id: "msg-2",
        sender: "user",
        text: "Sabda, berapa suhu ruangan sekarang?",
        timestamp: toWibIsoString(new Date(now - 15 * 60_000)),
        isSimulated: true,
      },
      {
        id: "msg-3",
        sender: "sabda",
        text: "Berdasarkan sensor DHT22 pada ESP32 V1 (simulasi), suhu ruangan saat ini 28.4 C dengan kelembapan 65 %RH.",
        timestamp: toWibIsoString(new Date(now - 15 * 60_000 + 2_000)),
        actionBadge: "Fungsi baca_suhu (contoh)",
        isSimulated: true,
      },
      {
        id: "msg-4",
        sender: "user",
        text: "Sabda, nyalakan lampu ruang tamu.",
        timestamp: toWibIsoString(new Date(now - 3 * 60_000 - 2_000)),
        isSimulated: true,
      },
      {
        id: "msg-5",
        sender: "sabda",
        text: "Baik, perintah set_lampu untuk menyalakan lampu ruang tamu sudah diteruskan ke ESP32 V1.",
        timestamp: toWibIsoString(new Date(now - 3 * 60_000)),
        actionBadge: "Perintah dieksekusi (simulasi)",
        isSimulated: true,
      },
    ],
  };
}

export function getMockAssistantSession(): SimulatedPayload<AssistantSession> {
  const now = Date.now();
  return {
    isSimulated: true,
    updatedAt: toWibIsoString(new Date(now)),
    data: {
      sessionId: "SIM-XZ-2026-001",
      deviceName: "SABDA (ESP32-S3)",
      startedAt: toWibIsoString(new Date(now - 35 * 60_000)),
      serviceStatus: "active",
      isSimulated: true,
    },
  };
}
