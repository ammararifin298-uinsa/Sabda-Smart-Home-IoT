import type {
  LampStateMap,
  SensorRange,
  SensorReading,
  SimulatedPayload,
} from "@/types/sabda";
import { toWibIsoString } from "@/lib/time";

function buildWibDate(
  baseNowMs: number,
  dayOffset: number,
  hourWib: number,
  minuteWib: number = 0
): Date {
  const wibOffsetMs = 7 * 60 * 60 * 1000;
  const baseWib = new Date(baseNowMs + wibOffsetMs);
  const year = baseWib.getUTCFullYear();
  const month = baseWib.getUTCMonth();
  const day = baseWib.getUTCDate() + dayOffset;
  const utcMs =
    Date.UTC(year, month, day, hourWib, minuteWib, 0) - wibOffsetMs;
  return new Date(utcMs);
}

/**
 * Menghasilkan data historis sensor DHT22 yang realistis
 * dengan pusat suhu 28.4 C dan kelembapan 65 %RH (isSimulated: true).
 * Rentang "30d" mencakup 30 hari yang lalu (H-30) hingga 7 hari ke depan (H+7).
 */
export function generateSensorHistory(
  range: SensorRange,
  currentLamps: LampStateMap = { ruang_tamu: true, kamar: true, dapur: false }
): SimulatedPayload<SensorReading[]> {
  const now = Date.now();

  if (range === "30d") {
    const readings: SensorReading[] = [];
    let seq = 0;

    for (let dayOffset = -30; dayOffset <= 7; dayOffset++) {
      // 2 titik per hari (08:00 pagi dan 18:00 sore WIB) agar tren harian terlihat halus
      const slots = [
        { hour: 8, minute: 0, tempBias: -0.7, humBias: 4 },
        { hour: 18, minute: 0, tempBias: 0.6, humBias: -3 },
      ];

      for (const slot of slots) {
        seq++;
        const dt = buildWibDate(now, dayOffset, slot.hour, slot.minute);
        const wave = Math.sin(seq * 0.42);
        const wave2 = Math.cos(seq * 0.23);

        const isCurrentSlot = dayOffset === 0 && slot.hour === 18;
        const temp = isCurrentSlot
          ? 28.4
          : Number((28.2 + slot.tempBias + wave * 0.9 + wave2 * 0.35).toFixed(1));
        const hum = isCurrentSlot
          ? 65
          : Math.round(65 + slot.humBias - wave * 4 + wave2 * 2);

        readings.push({
          device_id: "sabda-node-01",
          timestamp: toWibIsoString(dt),
          temperature: Math.min(31.8, Math.max(25.6, temp)),
          humidity: Math.min(80, Math.max(50, hum)),
          status: "ok",
          rssi: -57 - (seq % 6),
          uptime_s: 14_400 + ((seq * 1800) % 86_400),
          lampu: { ...currentLamps },
        });
      }
    }

    return {
      isSimulated: true,
      updatedAt: toWibIsoString(new Date(now)),
      data: readings,
    };
  }

  const pointsConfig: Record<
    Exclude<SensorRange, "30d">,
    { count: number; stepMs: number }
  > = {
    "1h": { count: 18, stepMs: 3 * 60_000 },
    "6h": { count: 24, stepMs: 15 * 60_000 },
    "24h": { count: 28, stepMs: 50 * 60_000 },
    "7d": { count: 28, stepMs: 6 * 60 * 60_000 },
  };

  const { count, stepMs } = pointsConfig[range];
  const readings: SensorReading[] = [];

  for (let i = count - 1; i >= 0; i--) {
    const t = now - i * stepMs;
    const wave = Math.sin((count - i) * 0.55);
    const wave2 = Math.cos((count - i) * 0.35);

    const temp =
      i === 0
        ? 28.4
        : Number((28.4 + wave * 1.1 + wave2 * 0.4).toFixed(1));
    const hum =
      i === 0
        ? 65
        : Math.round(65 - wave * 4 + wave2 * 3);

    readings.push({
      device_id: "sabda-node-01",
      timestamp: toWibIsoString(new Date(t)),
      temperature: temp,
      humidity: Math.min(82, Math.max(48, hum)),
      status: "ok",
      rssi: -58 - (i % 5),
      uptime_s: Math.max(600, 16_320 - i * Math.floor(stepMs / 1000)),
      lampu: { ...currentLamps },
    });
  }

  return {
    isSimulated: true,
    updatedAt: toWibIsoString(new Date(now)),
    data: readings,
  };
}

export function generateNextSimulatedReading(
  previous: SensorReading | undefined,
  currentLamps: LampStateMap
): SimulatedPayload<SensorReading> {
  const baseTemp = previous?.temperature ?? 28.4;
  const baseHum = previous?.humidity ?? 65;

  const tempPull = (28.4 - baseTemp) * 0.25;
  const humPull = (65 - baseHum) * 0.25;
  const nextTemp = Number(
    Math.min(31.5, Math.max(25.5, baseTemp + tempPull + (Math.random() - 0.5) * 0.4)).toFixed(1)
  );
  const nextHum = Math.round(
    Math.min(78, Math.max(52, baseHum + humPull + (Math.random() - 0.5) * 2.4))
  );

  const nowIso = toWibIsoString();
  return {
    isSimulated: true,
    updatedAt: nowIso,
    data: {
      device_id: "sabda-node-01",
      timestamp: nowIso,
      temperature: nextTemp,
      humidity: nextHum,
      status: "ok",
      rssi: -58 - Math.floor(Math.random() * 5),
      uptime_s: (previous?.uptime_s ?? 16_320) + 5,
      lampu: { ...currentLamps },
    },
  };
}
