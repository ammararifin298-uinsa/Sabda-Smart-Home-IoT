import type {
  LampStateMap,
  SensorRange,
  SensorReading,
  SimulatedPayload,
} from "@/types/sabda";
import { toWibIsoString } from "@/lib/time";

/**
 * Menghasilkan data historis sensor DHT22 yang realistis
 * dengan pusat suhu 28.4 C dan kelembapan 65 %RH (isSimulated: true).
 */
export function generateSensorHistory(
  range: SensorRange,
  currentLamps: LampStateMap = { ruang_tamu: true, kamar: true, dapur: false }
): SimulatedPayload<SensorReading[]> {
  const now = Date.now();
  const pointsConfig: Record<SensorRange, { count: number; stepMs: number }> = {
    "1h": { count: 18, stepMs: 3 * 60_000 },
    "6h": { count: 24, stepMs: 15 * 60_000 },
    "24h": { count: 28, stepMs: 50 * 60_000 },
    "7d": { count: 28, stepMs: 6 * 60 * 60_000 },
  };

  const { count, stepMs } = pointsConfig[range];
  const readings: SensorReading[] = [];

  for (let i = count - 1; i >= 0; i--) {
    const t = now - i * stepMs;
    // Smooth deterministic wave so charts look realistic and consistent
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

  // Small realistic drift anchored near 28.4 C & 65 %RH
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
