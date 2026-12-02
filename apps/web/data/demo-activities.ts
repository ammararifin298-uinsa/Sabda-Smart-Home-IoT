import type { ActivityEvent, SimulatedPayload } from "@/types/sabda";
import { toWibIsoString } from "@/lib/time";

const ROOMS = [
  { key: "ruang_tamu", label: "Ruang Tamu", gpio: "GPIO 23" },
  { key: "kamar", label: "Kamar", gpio: "GPIO 4" },
  { key: "dapur", label: "Dapur", gpio: "GPIO 19" },
] as const;

const ACTORS = ["Admin Rumah", "Istri"] as const;

const VOICE_SCENARIOS = [
  {
    tool: "set_lampu",
    title: "Perintah suara set_lampu diterima",
    prompt: "Sabda, nyalakan lampu ruang tamu.",
    detail: "Diteruskan dari Xiaozhi AI (ESP32-S3) via MCP ke ESP32 V1 (GPIO 23).",
  },
  {
    tool: "baca_suhu",
    title: "Perintah suara baca_suhu diproses",
    prompt: "Sabda, berapa suhu ruangan sekarang?",
    detail: "Xiaozhi AI membaca data DHT22 terbaru dari gateway SABDA.",
  },
  {
    tool: "set_lampu",
    title: "Perintah suara set_lampu diterima",
    prompt: "Sabda, matikan lampu dapur.",
    detail: "Diteruskan dari Xiaozhi AI (ESP32-S3) via MCP ke ESP32 V1 (GPIO 19).",
  },
  {
    tool: "set_lampu",
    title: "Perintah suara set_lampu diterima",
    prompt: "Sabda, nyalakan lampu kamar.",
    detail: "Diteruskan dari Xiaozhi AI (ESP32-S3) via MCP ke ESP32 V1 (GPIO 4).",
  },
] as const;

const SYSTEM_SCENARIOS = [
  {
    title: "Pemeriksaan kesehatan microservice selesai",
    detail:
      "Status gateway, telemetry-service, relay-command-service, device-service, dan activity-service seluruhnya normal.",
  },
  {
    title: "Sesi autentikasi RBAC tercatat",
    detail:
      "Akses dashboard terverifikasi dengan sesi peran keluarga aktif (Mode Demo).",
  },
  {
    title: "Sinkronisasi konfigurasi perangkat lokal",
    detail:
      "Parameter interval polling 5 detik dan ambang putus koneksi 30 detik tersinkronisasi.",
  },
  {
    title: "Pencadangan log aktivitas harian",
    detail:
      "Ringkasan riwayat sensor DHT22 dan perintah lampu harian berhasil diarsipkan.",
  },
] as const;

const CONNECTION_SCENARIOS = [
  {
    title: "ESP32 V1 terhubung stabil ke jaringan Wi-Fi",
    detail: "Heartbeat node IoT aktif dengan interval polling 5 detik dan kualitas sinyal RSSI baik.",
    deviceId: "sabda-node-01",
  },
  {
    title: "Xiaozhi AI ESP32-S3 terhubung ke layanan suara",
    detail: "Kanal WebSocket dan MCP Bahasa Indonesia siap menerima perintah set_lampu dan baca_suhu.",
    deviceId: "sabda-voice-01",
  },
  {
    title: "Rekoneksi otomatis ESP32 V1 berhasil",
    detail: "Node IoT kembali mengirim telemetri DHT22 dan mengecek antrean perintah lampu.",
    deviceId: "sabda-node-01",
  },
] as const;

/**
 * Membuat Date pada tanggal (now + dayOffset hari) dengan jam & menit tertentu dalam zona WIB (+07:00).
 */
function buildWibDate(
  baseNowMs: number,
  dayOffset: number,
  hourWib: number,
  minuteWib: number,
  secondWib: number = 0
): Date {
  const wibOffsetMs = 7 * 60 * 60 * 1000;
  const baseWib = new Date(baseNowMs + wibOffsetMs);
  const year = baseWib.getUTCFullYear();
  const month = baseWib.getUTCMonth();
  const day = baseWib.getUTCDate() + dayOffset;
  const utcMs =
    Date.UTC(year, month, day, hourWib, minuteWib, secondWib) - wibOffsetMs;
  return new Date(utcMs);
}

/**
 * Menghasilkan database riwayat aktivitas Mode Demo yang lengkap di seluruh 5 kategori
 * (sensor, lamp, voice, connection, system) dengan rentang:
 * - Hari ini (aktivitas terbaru, tampil paling atas)
 * - 30 hari yang lalu (H-1 hingga H-30)
 * - 7 hari ke depan (H+1 hingga H+7, jadwal/simulasi mendatang)
 */
export function createInitialActivities(): SimulatedPayload<ActivityEvent[]> {
  const now = Date.now();
  const events: ActivityEvent[] = [];

  // 1. Aktivitas terbaru hari ini (menit-menit terakhir, mencakup seluruh 5 kategori)
  events.push(
    {
      id: "demo-today-01",
      category: "lamp",
      title: "Lampu Ruang Tamu dinyalakan oleh Admin Rumah",
      detail:
        "Perintah #208 dieksekusi oleh ESP32 V1 (GPIO 23, sumber: perintah suara set_lampu) dan terkonfirmasi.",
      timestamp: toWibIsoString(new Date(now - 3 * 60_000)),
      device_id: "sabda-node-01",
    },
    {
      id: "demo-today-02",
      category: "voice",
      title: "Perintah suara set_lampu diterima",
      detail:
        'Percakapan Xiaozhi AI: "Sabda, nyalakan lampu ruang tamu." Diteruskan via MCP ke ESP32 V1.',
      timestamp: toWibIsoString(new Date(now - 3 * 60_000 - 4_000)),
      device_id: "sabda-voice-01",
    },
    {
      id: "demo-today-03",
      category: "sensor",
      title: "Data sensor DHT22 diperbarui",
      detail:
        "Pembacaan simulasi: Suhu 28.4 C, Kelembapan 65 %RH, RSSI -58 dBm, status sensor ok.",
      timestamp: toWibIsoString(new Date(now - 6 * 60_000)),
      device_id: "sabda-node-01",
    },
    {
      id: "demo-today-04",
      category: "lamp",
      title: "Lampu Dapur dimatikan oleh Istri",
      detail:
        "Perintah #207 dikirim dari dashboard ke ESP32 V1 (GPIO 19) dan terkonfirmasi.",
      timestamp: toWibIsoString(new Date(now - 12 * 60_000)),
      device_id: "sabda-node-01",
    },
    {
      id: "demo-today-05",
      category: "voice",
      title: "Perintah suara baca_suhu diproses",
      detail:
        'Percakapan Xiaozhi AI: "Sabda, berapa suhu ruangan sekarang?" Jawaban suara: 28.4 C dan 65 %RH.',
      timestamp: toWibIsoString(new Date(now - 18 * 60_000)),
      device_id: "sabda-voice-01",
    },
    {
      id: "demo-today-06",
      category: "connection",
      title: "ESP32 V1 dan Xiaozhi AI terhubung ke mode simulasi",
      detail:
        "Interval pembaruan sensor diatur 5 detik dengan ambang putus koneksi 30 detik.",
      timestamp: toWibIsoString(new Date(now - 32 * 60_000)),
      device_id: "sabda-node-01",
    },
    {
      id: "demo-today-07",
      category: "system",
      title: "Sesi dashboard SABDA dimulai (Mode Demo)",
      detail:
        "Semua data telemetri DHT22, kontrol 3 lampu LED GPIO, dan riwayat 30 hari lalu hingga 7 hari ke depan berjalan pada simulasi lokal.",
      timestamp: toWibIsoString(new Date(now - 48 * 60_000)),
      device_id: "sabda-system",
    },
    {
      id: "demo-today-08",
      category: "system",
      title: "Verifikasi login RBAC Admin Rumah berhasil",
      detail:
        "Pengguna Admin Rumah masuk ke dashboard SABDA dengan hak akses penuh untuk kontrol perangkat dan pengaturan.",
      timestamp: toWibIsoString(new Date(now - 64 * 60_000)),
      device_id: "sabda-system",
    }
  );

  // 2. Riwayat 30 hari ke belakang (H-1 sampai H-30), 5 kategori lengkap setiap hari
  for (let daysAgo = 1; daysAgo <= 30; daysAgo++) {
    const idx = daysAgo;
    const room = ROOMS[idx % ROOMS.length];
    const actor = ACTORS[idx % ACTORS.length];
    const turnOn = idx % 2 === 0;
    const voice = VOICE_SCENARIOS[idx % VOICE_SCENARIOS.length];
    const conn = CONNECTION_SCENARIOS[idx % CONNECTION_SCENARIOS.length];
    const sys = SYSTEM_SCENARIOS[idx % SYSTEM_SCENARIOS.length];
    const temp = Number((27.2 + ((idx * 7) % 26) * 0.1).toFixed(1));
    const hum = 58 + ((idx * 5) % 16);
    const rssi = -56 - (idx % 9);
    const cmdNo = 200 - daysAgo * 2;

    // Malam 20:45 - Lampu
    events.push({
      id: `demo-past-${daysAgo}-lamp`,
      category: "lamp",
      title: `Lampu ${room.label} ${turnOn ? "dinyalakan" : "dimatikan"} oleh ${actor}`,
      detail: `Perintah #${cmdNo} dieksekusi oleh ESP32 V1 (${room.gpio}) dan terkonfirmasi dalam 0.8 detik.`,
      timestamp: toWibIsoString(buildWibDate(now, -daysAgo, 20, 45 - (idx % 12), 14)),
      device_id: "sabda-node-01",
    });

    // Sore 18:15 - Perintah suara
    events.push({
      id: `demo-past-${daysAgo}-voice`,
      category: "voice",
      title: voice.title,
      detail: `Percakapan Xiaozhi AI: "${voice.prompt}" ${voice.detail}`,
      timestamp: toWibIsoString(buildWibDate(now, -daysAgo, 18, 15 + (idx % 15), 22)),
      device_id: "sabda-voice-01",
    });

    // Siang 13:30 - Sensor DHT22
    events.push({
      id: `demo-past-${daysAgo}-sensor`,
      category: "sensor",
      title: "Pembacaan rutin sensor DHT22 tercatat",
      detail: `Suhu ${temp.toFixed(1)} C, Kelembapan ${hum} %RH, RSSI ${rssi} dBm, status sensor ok.`,
      timestamp: toWibIsoString(buildWibDate(now, -daysAgo, 13, 30 + (idx % 20), 5)),
      device_id: "sabda-node-01",
    });

    // Pagi 08:20 - Koneksi perangkat
    events.push({
      id: `demo-past-${daysAgo}-conn`,
      category: "connection",
      title: conn.title,
      detail: `${conn.detail} (RSSI ${rssi} dBm).`,
      timestamp: toWibIsoString(buildWibDate(now, -daysAgo, 8, 20 + (idx % 18), 40)),
      device_id: conn.deviceId,
    });

    // Pagi 07:05 - Sistem
    events.push({
      id: `demo-past-${daysAgo}-sys`,
      category: "system",
      title: sys.title,
      detail: sys.detail,
      timestamp: toWibIsoString(buildWibDate(now, -daysAgo, 7, 5 + (idx % 10), 10)),
      device_id: "sabda-system",
    });
  }

  // 3. Data 7 hari ke depan (H+1 sampai H+7), 5 kategori lengkap setiap hari
  for (let daysAhead = 1; daysAhead <= 7; daysAhead++) {
    const idx = daysAhead;
    const room = ROOMS[idx % ROOMS.length];
    const actor = ACTORS[idx % ACTORS.length];
    const turnOn = idx % 2 === 1;
    const voice = VOICE_SCENARIOS[idx % VOICE_SCENARIOS.length];
    const conn = CONNECTION_SCENARIOS[idx % CONNECTION_SCENARIOS.length];
    const sys = SYSTEM_SCENARIOS[idx % SYSTEM_SCENARIOS.length];
    const temp = Number((27.6 + ((idx * 3) % 18) * 0.1).toFixed(1));
    const hum = 60 + ((idx * 4) % 12);
    const cmdNo = 210 + daysAhead * 2;

    // Pagi 07:30 - Sistem (jadwal pemeliharaan/backup)
    events.push({
      id: `demo-future-${daysAhead}-sys`,
      category: "system",
      title: `Jadwal sistem: ${sys.title}`,
      detail: `${sys.detail} (Jadwal simulasi H+${daysAhead}).`,
      timestamp: toWibIsoString(buildWibDate(now, daysAhead, 7, 30, 0)),
      device_id: "sabda-system",
    });

    // Pagi 09:00 - Koneksi perangkat
    events.push({
      id: `demo-future-${daysAhead}-conn`,
      category: "connection",
      title: `Jadwal cek koneksi: ${conn.title}`,
      detail: `${conn.detail} (Simulasi pemantauan H+${daysAhead}).`,
      timestamp: toWibIsoString(buildWibDate(now, daysAhead, 9, 0, 0)),
      device_id: conn.deviceId,
    });

    // Siang 12:30 - Sensor DHT22
    events.push({
      id: `demo-future-${daysAhead}-sensor`,
      category: "sensor",
      title: "Simulasi pencatatan berkala sensor DHT22",
      detail: `Estimasi pembacaan: Suhu ${temp.toFixed(1)} C, Kelembapan ${hum} %RH, status sensor ok.`,
      timestamp: toWibIsoString(buildWibDate(now, daysAhead, 12, 30, 0)),
      device_id: "sabda-node-01",
    });

    // Sore 18:00 - Perintah suara
    events.push({
      id: `demo-future-${daysAhead}-voice`,
      category: "voice",
      title: `Simulasi suara: ${voice.title}`,
      detail: `Skenario Xiaozhi AI: "${voice.prompt}" ${voice.detail}`,
      timestamp: toWibIsoString(buildWibDate(now, daysAhead, 18, 0, 0)),
      device_id: "sabda-voice-01",
    });

    // Malam 19:30 - Lampu
    events.push({
      id: `demo-future-${daysAhead}-lamp`,
      category: "lamp",
      title: `Jadwal Lampu ${room.label} ${turnOn ? "dinyalakan" : "dimatikan"} (${actor})`,
      detail: `Skenario perintah #${cmdNo} untuk ESP32 V1 (${room.gpio}) pada simulasi H+${daysAhead}.`,
      timestamp: toWibIsoString(buildWibDate(now, daysAhead, 19, 30, 0)),
      device_id: "sabda-node-01",
    });
  }

  return {
    isSimulated: true,
    updatedAt: toWibIsoString(new Date(now)),
    data: events,
  };
}
