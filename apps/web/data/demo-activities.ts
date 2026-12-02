import type { ActivityEvent, SimulatedPayload } from "@/types/sabda";
import { toWibIsoString } from "@/lib/time";

export function createInitialActivities(): SimulatedPayload<ActivityEvent[]> {
  const now = Date.now();
  return {
    isSimulated: true,
    updatedAt: toWibIsoString(new Date(now)),
    data: [
      {
        id: "act-108",
        category: "lamp",
        title: "Lampu Ruang Tamu dinyalakan",
        detail:
          "Perintah #105 dieksekusi oleh ESP32 V1 (sumber: perintah suara set_lampu) dan terkonfirmasi.",
        timestamp: toWibIsoString(new Date(now - 3 * 60_000)),
        device_id: "sabda-node-01",
      },
      {
        id: "act-107",
        category: "voice",
        title: "Perintah suara set_lampu diterima (contoh)",
        detail:
          'Percakapan contoh: "Sabda, nyalakan lampu ruang tamu." Diteruskan via MCP ke ESP32 V1.',
        timestamp: toWibIsoString(new Date(now - 3 * 60_000 - 2_000)),
        device_id: "sabda-voice-01",
      },
      {
        id: "act-106",
        category: "sensor",
        title: "Data sensor DHT22 diperbarui",
        detail: "Pembacaan simulasi: Suhu 28.4 C, Kelembapan 65 %RH, status sensor ok.",
        timestamp: toWibIsoString(new Date(now - 6 * 60_000)),
        device_id: "sabda-node-01",
      },
      {
        id: "act-105",
        category: "lamp",
        title: "Lampu Dapur dimatikan",
        detail: "Perintah #104 dikirim dari dashboard dan terkonfirmasi oleh ESP32 V1.",
        timestamp: toWibIsoString(new Date(now - 10 * 60_000)),
        device_id: "sabda-node-01",
      },
      {
        id: "act-104",
        category: "voice",
        title: "Perintah suara baca_suhu diproses (contoh)",
        detail:
          'Percakapan contoh: "Sabda, berapa suhu ruangan sekarang?" Hasil simulasi: 28.4 C.',
        timestamp: toWibIsoString(new Date(now - 15 * 60_000)),
        device_id: "sabda-voice-01",
      },
      {
        id: "act-103",
        category: "lamp",
        title: "Lampu Kamar dinyalakan",
        detail: "Perintah #103 dieksekusi oleh ESP32 V1 dan terkonfirmasi.",
        timestamp: toWibIsoString(new Date(now - 18 * 60_000)),
        device_id: "sabda-node-01",
      },
      {
        id: "act-102",
        category: "connection",
        title: "ESP32 V1 terhubung ke mode polling simulasi",
        detail: "Interval pembaruan sensor diatur 5 detik dengan ambang putus 30 detik.",
        timestamp: toWibIsoString(new Date(now - 45 * 60_000)),
        device_id: "sabda-node-01",
      },
      {
        id: "act-101",
        category: "system",
        title: "Sesi dashboard SABDA dimulai (Mode Simulasi)",
        detail:
          "Semua data telemetri, kontrol lampu LED, dan percakapan berjalan dalam mode simulasi lokal.",
        timestamp: toWibIsoString(new Date(now - 70 * 60_000)),
      },
    ],
  };
}
