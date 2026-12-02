import type { DeviceExtended, SimulatedPayload } from "@/types/sabda";
import { toWibIsoString } from "@/lib/time";

/**
 * Daftar perangkat sesuai arsitektur aktual SABDA (2 perangkat):
 * 1. ESP32-S3 "SABDA", Voice Assistant (Xiaozhi bawaan, TIDAK mengirim telemetri).
 * 2. ESP32 V1, IoT Node (3 lampu + sensor DHT22, sumber data dashboard).
 *
 * Firmware yang belum diketahui wajib bernilai null dan ditampilkan "Belum tercatat".
 */
export function getMockDevices(): SimulatedPayload<DeviceExtended[]> {
  const now = toWibIsoString();
  return {
    isSimulated: true,
    updatedAt: now,
    data: [
      {
        id: "sabda-voice-01",
        name: "SABDA (ESP32-S3)",
        type: "ESP32-S3",
        role: "Main Voice Assistant",
        reportsTelemetry: false,
        firmware: null,
        capabilities: [
          "Firmware Xiaozhi bawaan",
          "Mikrofon dan Speaker terintegrasi",
          "Layar OLED status asisten",
          "Perintah suara set_lampu dan baca_suhu",
          "Terhubung ke ESP32 V1 melalui MCP",
        ],
        lastSeen: null,
        connectionStatus: "standby",
        connectivity: "Cloud Xiaozhi melalui MCP / WebSocket (simulasi)",
        notes:
          "Perangkat ini memakai firmware Xiaozhi bawaan dan TIDAK mengirim telemetri langsung ke backend dashboard.",
        isSimulated: true,
      },
      {
        id: "sabda-node-01",
        name: "ESP32 V1 IoT Node",
        type: "ESP32 V1",
        role: "IoT Node (3 Lampu + DHT22)",
        reportsTelemetry: true,
        firmware: null,
        capabilities: [
          "Lampu LED Ruang Tamu (GPIO 23)",
          "Lampu LED Kamar (GPIO 4)",
          "Lampu LED Dapur (GPIO 19)",
          "Sensor Suhu dan Kelembapan DHT22",
          "Pelaporan telemetri periodik tiap 5 detik",
        ],
        lastSeen: now,
        connectionStatus: "online",
        connectivity: "Wi-Fi dengan HTTP Polling / MCP Bridge (simulasi)",
        notes:
          "Sumber data utama sensor DHT22 dan status aktual 3 lampu untuk dashboard SABDA.",
        isSimulated: true,
      },
    ],
  };
}
