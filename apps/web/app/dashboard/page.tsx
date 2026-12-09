"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Bed,
  Bot,
  Clock,
  Cpu,
  Droplets,
  Lightbulb,
  Loader2,
  MessageSquare,
  Mic,
  Radio,
  Sofa,
  Thermometer,
  UtensilsCrossed,
  Zap,
} from "lucide-react";
import { useDeviceState } from "@/hooks/use-device-state";
import { useAuth } from "@/hooks/use-auth";
import { usePageLoading } from "@/hooks/use-page-loading";
import { DashboardPageSkeleton } from "@/components/ui/page-states";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataModeBadge } from "@/components/ui/data-mode-badge";
import { SoundBars } from "@/components/ui/motion-kit";
import { Switch } from "@/components/ui/switch";
import { HouseIllustration } from "@/components/dashboard/house-illustration";
import { SensorChart } from "@/components/sensors/sensor-chart";
import { ROOM_METADATA } from "@/data/lamps-config";
import { generateSensorHistory } from "@/data/demo-sensors";
import { fetchLiveTelemetryHistory } from "@/lib/api/sabda-api";
import {
  formatDateHeader,
  formatTimeShort,
  formatUpdatedSecondsAgo,
  formatUptime,
} from "@/lib/time";
import type { SensorRange, SensorReading } from "@/types/sabda";
import { cn } from "@/lib/utils";

const RANGE_OPTIONS: { value: SensorRange; label: string }[] = [
  { value: "1h", label: "1 Jam" },
  { value: "6h", label: "6 Jam" },
  { value: "24h", label: "24 Jam" },
  { value: "7d", label: "7 Hari" },
];

function RoomIcon({ name }: { name: "sofa" | "bed" | "utensils" }) {
  if (name === "bed") return <Bed className="size-4" />;
  if (name === "utensils") return <UtensilsCrossed className="size-4" />;
  return <Sofa className="size-4" />;
}

export default function DashboardOverviewPage() {
  const isLoading = usePageLoading(600);
  const { user } = useAuth();
  const {
    lamps,
    pendingLamps,
    toggleLamp,
    activeLampCount,
    latestSensor,
    previousSensor,
    sensorReadings,
    sensorStatus,
    activities,
    chatMessages,
    hasLiveVoiceChats,
    devices,
    settings,
    lastUpdatedMs,
    backendConnected,
    isSimulated,
  } = useDeviceState();

  const [range, setRange] = useState<SensorRange>("24h");
  const [liveRangeReadings, setLiveRangeReadings] = useState<SensorReading[] | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!backendConnected || range === "24h") {
      setLiveRangeReadings(null);
      return;
    }
    let cancelled = false;
    void fetchLiveTelemetryHistory(range)
      .then((rows) => {
        if (!cancelled) setLiveRangeReadings(rows);
      })
      .catch(() => {
        if (!cancelled) setLiveRangeReadings(null);
      });
    return () => {
      cancelled = true;
    };
  }, [backendConnected, range, lastUpdatedMs]);

  const chartReadings = useMemo(() => {
    if (backendConnected) {
      if (range === "24h") return sensorReadings.slice(-48);
      return liveRangeReadings ?? sensorReadings.slice(-48);
    }
    if (range === "1h") return sensorReadings.slice(-24);
    return generateSensorHistory(range, lamps).data;
  }, [backendConnected, range, sensorReadings, liveRangeReadings, lamps]);

  if (isLoading) {
    return <DashboardPageSkeleton cards={4} />;
  }

  const tempValue = latestSensor.temperature ?? 28.4;
  const humValue = latestSensor.humidity ?? 65;
  const prevTemp = previousSensor?.temperature ?? 28.6;
  const prevHum = previousSensor?.humidity ?? 64;
  const tempDelta = Number((tempValue - prevTemp).toFixed(1));
  const humDelta = Math.round(humValue - prevHum);

  const lampPercent = Math.round((activeLampCount / 3) * 100);
  const ringRadius = 20;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - activeLampCount / 3);

  const onlineDevices = devices.filter((d) => d.connectionStatus !== "offline").length;

  return (
    <div className="stagger space-y-6">
      {/* Greeting Header (no emoji) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-xl font-bold text-[#0B1F4B] sm:text-2xl">
            Selamat datang, {user?.name ?? settings.profileName}
          </h2>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-[#64708A]">
            <span>{nowMs ? formatDateHeader(new Date(nowMs)) : "Memuat tanggal..."}</span>
            <span aria-hidden="true" className="text-[#CBD7EC]">|</span>
            <span className="inline-flex items-center gap-1 font-medium text-[#0B1F4B]">
              <Clock className="size-3.5 text-[#1D5FFF]" />
              {nowMs
                ? new Intl.DateTimeFormat("id-ID", {
                    timeZone: "Asia/Jakarta",
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: false,
                  }).format(new Date(nowMs))
                : "--:--:--"}{" "}
              WIB
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DataModeBadge />
          <StatusBadge variant="neutral" className="bg-white">
            {nowMs ? formatUpdatedSecondsAgo(lastUpdatedMs, nowMs) : "Menyinkronkan..."}
          </StatusBadge>
        </div>
      </div>

      {/* Row 1: 4 Summary KPI Cards (2x2 compact grid on mobile) */}
      <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {/* Card 1: Perangkat Online */}
        <div className="sabda-card p-3.5 sm:p-5 flex items-center justify-center sm:justify-between gap-2 sm:gap-4">
          <div className="flex flex-col items-center text-center sm:flex-row sm:text-left gap-2 sm:gap-3.5 min-w-0">
            <div className="flex size-9 sm:size-12 shrink-0 items-center justify-center rounded-full tint-blue">
              <Cpu className="size-4 sm:size-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] sm:text-xs font-medium text-[#64708A]">Perangkat</p>
              <p className="mt-0.5 font-heading text-lg sm:text-[26px] font-extrabold leading-tight text-[#0B1F4B]">
                {onlineDevices} / {devices.length}
              </p>
            </div>
          </div>
          <StatusBadge
            variant={!isSimulated && backendConnected ? "live" : "simulasi"}
            className="hidden sm:inline-flex"
          >
            {!isSimulated && backendConnected ? "Live" : "Demo"}
          </StatusBadge>
        </div>

        {/* Card 2: Lampu Aktif + Progress Ring */}
        <div className="sabda-card p-3.5 sm:p-5 flex items-center justify-center sm:justify-between gap-2 sm:gap-4">
          <div className="flex flex-col items-center text-center sm:flex-row sm:text-left gap-2 sm:gap-3.5 min-w-0">
            <div className="flex size-9 sm:size-12 shrink-0 items-center justify-center rounded-full tint-amber">
              <Lightbulb className="size-4 sm:size-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] sm:text-xs font-medium text-[#64708A]">Lampu Aktif</p>
              <p className="mt-0.5 font-heading text-lg sm:text-[26px] font-extrabold leading-tight text-[#0B1F4B]">
                {activeLampCount} / 3
              </p>
            </div>
          </div>
          <div className="relative hidden size-12 items-center justify-center sm:flex">
            <svg className="size-12 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
              <circle
                cx="24"
                cy="24"
                r={ringRadius}
                fill="none"
                stroke="#E4E9F2"
                strokeWidth="4.5"
              />
              <circle
                cx="24"
                cy="24"
                r={ringRadius}
                fill="none"
                stroke="#1D5FFF"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-all duration-300"
              />
            </svg>
            <span className="absolute text-[11px] font-bold text-[#0B1F4B]">
              {lampPercent}%
            </span>
          </div>
        </div>

        {/* Card 3: Suhu Ruangan */}
        <div className="sabda-card p-3.5 sm:p-5 flex items-center justify-center sm:justify-between gap-2 sm:gap-3">
          <div className="flex flex-col items-center text-center sm:flex-row sm:text-left gap-2 sm:gap-3.5 min-w-0">
            <div className="flex size-9 sm:size-12 shrink-0 items-center justify-center rounded-full tint-cyan">
              <Thermometer className="size-4 sm:size-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] sm:text-xs font-medium text-[#64708A]">Suhu Ruang</p>
              <p className="mt-0.5 font-heading text-lg sm:text-[26px] font-extrabold leading-tight text-[#0B1F4B]">
                {sensorStatus === "ok" ? `${tempValue.toFixed(1)} °C` : "-- °C"}
              </p>
            </div>
          </div>
          <StatusBadge
            variant={tempDelta <= 0 ? "success" : "warning"}
            className="hidden sm:inline-flex text-[11px]"
          >
            {tempDelta >= 0 ? `+${tempDelta}` : tempDelta} °C
          </StatusBadge>
        </div>

        {/* Card 4: Kelembapan */}
        <div className="sabda-card p-3.5 sm:p-5 flex items-center justify-center sm:justify-between gap-2 sm:gap-3">
          <div className="flex flex-col items-center text-center sm:flex-row sm:text-left gap-2 sm:gap-3.5 min-w-0">
            <div className="flex size-9 sm:size-12 shrink-0 items-center justify-center rounded-full tint-violet">
              <Droplets className="size-4 sm:size-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] sm:text-xs font-medium text-[#64708A]">Kelembapan</p>
              <p className="mt-0.5 font-heading text-lg sm:text-[26px] font-extrabold leading-tight text-[#0B1F4B]">
                {sensorStatus === "ok" ? `${humValue} %RH` : "-- %RH"}
              </p>
            </div>
          </div>
          <StatusBadge
            variant={humDelta === 0 ? "neutral" : "success"}
            className="hidden sm:inline-flex text-[11px]"
          >
            {humDelta >= 0 ? `+${humDelta}%` : `${humDelta}%`}
          </StatusBadge>
        </div>
      </div>

      {/* Row 2: Miniatur Rumah + Toggle Panel (Left) & Sensor Lingkungan (Right) */}
      <div className="stagger grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Miniatur Rumah SABDA */}
        <section className="sabda-card p-5 sm:p-6 xl:col-span-7 flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3 sm:items-center">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#1D5FFF]">
                <Radio className="size-4" />
              </div>
              <div className="min-w-0">
                <h3 className="font-heading text-sm sm:text-base font-bold text-[#0B1F4B]">
                  Miniatur Rumah SABDA
                </h3>
                <p className="text-[11px] sm:text-xs text-[#64708A]">
                  Kontrol 3 lampu LED ESP32 V1.
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/control"
              className="inline-flex shrink-0 whitespace-nowrap items-center rounded-full border border-[#DCE8FA] bg-[#F5F9FF] px-3 py-1.5 text-[11px] sm:text-xs font-semibold text-[#1545AB] transition-colors hover:bg-[#EAF1FF]"
            >
              Kontrol Lengkap
            </Link>
          </div>

          {/* Full-width House Illustration on top + 3 horizontal room toggles below (zero empty space) */}
          <div className="flex flex-1 flex-col justify-between gap-4">
            <HouseIllustration
              lamps={lamps}
              interactive
              showLabels={false}
              onRoomClick={(room) => toggleLamp(room)}
              className="w-full"
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {ROOM_METADATA.map((room) => {
                const isOn = lamps[room.key];
                const isPending = pendingLamps[room.key];
                return (
                  <div
                    key={room.key}
                    className={cn(
                      "flex items-center justify-between gap-2.5 rounded-2xl border p-3.5 transition-colors",
                      isOn
                        ? "border-[#BFDBFE] bg-[#F5F9FF]"
                        : "border-[#E4E9F2] bg-[#F7F9FC]"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-xl",
                          isOn
                            ? "bg-[#1545AB] text-white"
                            : "bg-white text-[#64708A] border border-[#E4E9F2]"
                        )}
                      >
                        <RoomIcon name={room.iconName} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#0B1F4B]">
                          {room.label}
                        </p>
                        <div className="mt-0.5 flex items-center gap-1">
                          {isPending ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#D97706]">
                              <Loader2 className="size-3 animate-spin" />
                              Proses...
                            </span>
                          ) : (
                            <StatusBadge
                              variant={isOn ? "success" : "neutral"}
                              className="px-2 py-0 text-[10px]"
                            >
                              {isOn ? "ON" : "OFF"}
                            </StatusBadge>
                          )}
                        </div>
                      </div>
                    </div>

                    <Switch
                      checked={isOn}
                      disabled={isPending}
                      onCheckedChange={(checked) => toggleLamp(room.key, checked)}
                      aria-label={`Ubah lampu ${room.label}`}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Sensor Lingkungan (DHT22) */}
        <section className="sabda-card p-5 sm:p-6 xl:col-span-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-[#ECFEFF] text-[#06B6D4]">
                <Activity className="size-4" />
              </div>
              <div>
                <h3 className="font-heading text-base font-bold text-[#0B1F4B]">
                  Sensor Lingkungan (DHT22)
                </h3>
                <p className="text-xs text-[#64708A]">
                  Polling 5 detik, ESP32 V1
                </p>
              </div>
            </div>
            <StatusBadge variant={sensorStatus === "ok" ? "live" : "danger"}>
              {sensorStatus === "ok" ? "Live" : "Gangguan"}
            </StatusBadge>
          </div>

          {/* 2 Mini Sensor Metric Pills */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="rounded-2xl border border-[#CFFAFE] bg-[#F0FDFF] p-3.5 flex items-center justify-center gap-2.5 text-center sm:text-left">
              <Thermometer className="size-6 shrink-0 text-[#06B6D4]" />
              <div>
                <p className="font-heading text-lg font-bold text-[#0B1F4B]">
                  {sensorStatus === "ok" ? `${tempValue.toFixed(1)} °C` : "--"}
                </p>
                <p className="text-[11px] font-medium text-[#64708A]">
                  Suhu Ruangan
                </p>
              </div>
            </div>
            <div className="rounded-2xl border border-[#DDD6FE] bg-[#F7F5FF] p-3.5 flex items-center justify-center gap-2.5 text-center sm:text-left">
              <Droplets className="size-6 shrink-0 text-[#7C5CFF]" />
              <div>
                <p className="font-heading text-lg font-bold text-[#0B1F4B]">
                  {sensorStatus === "ok" ? `${humValue} %RH` : "--"}
                </p>
                <p className="text-[11px] font-medium text-[#64708A]">
                  Kelembapan
                </p>
              </div>
            </div>
          </div>

          {/* Legend + Range Filter */}
          <div className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center justify-center gap-4 text-xs text-[#64708A] sm:justify-start">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-3 rounded-full bg-[#06B6D4]" />
                Suhu (°C)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-3 rounded-full bg-[#7C5CFF]" />
                Kelembapan (%RH)
              </span>
            </div>

            <div className="grid w-full grid-cols-4 rounded-[10px] border border-[#E4E9F2] bg-[#F7F9FC] p-0.5 sm:inline-flex sm:w-auto">
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRange(opt.value)}
                  className={cn(
                    "rounded-lg px-2 py-1.5 text-center text-[11px] font-medium transition-colors sm:py-1",
                    range === opt.value
                      ? "bg-white text-[#1D5FFF] shadow-xs"
                      : "text-[#64708A] hover:text-[#0B1F4B]"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 min-h-[240px]">
            <SensorChart readings={chartReadings} mode="combined" height={240} />
          </div>

          {/* Ringkasan Statistik Lingkungan (mengisi area bawah secara informatif) */}
          {(() => {
            const validTemps = chartReadings
              .map((r) => r.temperature)
              .filter((t): t is number => t !== null);
            const validHums = chartReadings
              .map((r) => r.humidity)
              .filter((h): h is number => h !== null);
            const minTemp =
              validTemps.length > 0 ? Math.min(...validTemps) : null;
            const maxTemp =
              validTemps.length > 0 ? Math.max(...validTemps) : null;
            const avgHum =
              validHums.length > 0
                ? Math.round(
                    validHums.reduce((a, b) => a + b, 0) / validHums.length
                  )
                : null;
            const comfort =
              sensorStatus !== "ok"
                ? { label: "Menunggu Data", variant: "neutral" as const }
                : tempValue < 24
                  ? { label: "Sejuk", variant: "live" as const }
                  : tempValue <= 29
                    ? { label: "Nyaman", variant: "success" as const }
                    : { label: "Hangat", variant: "warning" as const };
            return (
              <div className="mt-4 space-y-3 border-t border-[#E4E9F2] pt-4">
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="flex flex-col items-center justify-center rounded-xl border border-[#E4EBF7] bg-[#F7FAFF] p-3 text-center">
                    <p className="text-[11px] text-[#64708A]">Suhu Min / Maks</p>
                    <p className="mt-1 font-heading text-xs font-bold text-[#0B1F4B] sm:text-sm">
                      {minTemp !== null && maxTemp !== null
                        ? `${minTemp.toFixed(1)}° / ${maxTemp.toFixed(1)}°C`
                        : "-- / --"}
                    </p>
                  </div>
                  <div className="flex flex-col items-center justify-center rounded-xl border border-[#E4EBF7] bg-[#F7FAFF] p-3 text-center">
                    <p className="text-[11px] text-[#64708A]">Rata Kelembapan</p>
                    <p className="mt-1 font-heading text-xs font-bold text-[#0B1F4B] sm:text-sm">
                      {avgHum !== null ? `${avgHum} %RH` : "-- %RH"}
                    </p>
                  </div>
                  <div className="flex flex-col items-center justify-center rounded-xl border border-[#E4EBF7] bg-[#F7FAFF] p-3 text-center">
                    <p className="text-[11px] text-[#64708A]">Kondisi Ruang</p>
                    <div className="mt-1 flex justify-center">
                      <StatusBadge variant={comfort.variant} className="text-[10px]">
                        {comfort.label}
                      </StatusBadge>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-center gap-2 text-xs text-[#64708A] sm:flex-row sm:justify-between">
                  <span className="text-center sm:text-left">
                    Menampilkan {chartReadings.length} titik pembacaan DHT22
                  </span>
                  <Link
                    href="/dashboard/sensors"
                    className="inline-flex shrink-0 items-center rounded-full border border-[#DCE8FA] bg-[#F5F9FF] px-3.5 py-1.5 text-xs font-semibold text-[#1545AB] transition-colors hover:bg-[#EAF1FF]"
                  >
                    Detail Sensor
                  </Link>
                </div>
              </div>
            );
          })()}
        </section>
      </div>

      {/* Row 3: Percakapan Terbaru, Aktivitas Terbaru, Ringkasan 2 Perangkat */}
      <div className="stagger grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Percakapan Terbaru */}
        <section className="sabda-card flex min-w-0 flex-col justify-between overflow-hidden p-5">
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                <MessageSquare className="size-4 shrink-0 text-[#1D5FFF]" />
                <h3 className="truncate font-heading text-sm font-bold text-[#0B1F4B]">
                  Percakapan Terbaru
                </h3>
              </div>
              <Link
                href="/dashboard/assistant"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#1D5FFF] hover:underline"
              >
                Lihat Semua
              </Link>
            </div>
            <StatusBadge
              variant={hasLiveVoiceChats && backendConnected ? "live" : "simulasi"}
              dot={hasLiveVoiceChats && backendConnected}
              className="mb-3 max-w-full text-[11px]"
            >
              {hasLiveVoiceChats && backendConnected
                ? "Terdeteksi dari Perintah Suara Xiaozhi (Live)"
                : "Percakapan contoh, simulasi suara Xiaozhi"}
            </StatusBadge>

            <div className="max-h-[360px] space-y-2.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {chatMessages.map((msg) => {
                const isBot = msg.sender === "sabda";
                return (
                  <div
                    key={msg.id}
                    className={cn(
                      "max-w-[85%] rounded-2xl border p-3 text-xs leading-relaxed",
                      isBot
                        ? "mr-auto rounded-tl-sm border-[#DCE8FF] bg-white text-[#0B1F4B]"
                        : "ml-auto rounded-tr-sm border-[#D6E4FF] bg-[#EEF4FF] text-[#0B1F4B]"
                    )}
                  >
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <span className="font-semibold inline-flex items-center gap-1">
                        {isBot ? (
                          <>
                            <Bot className="size-3.5 text-[#7C5CFF]" />
                            SABDA
                          </>
                        ) : (
                          "Anda"
                        )}
                      </span>
                      <span className="text-[10px] text-[#64708A]">
                        {formatTimeShort(msg.timestamp)}
                      </span>
                    </div>
                    <p>{msg.text}</p>
                    {msg.actionBadge && (
                      <span className="mt-2 inline-block rounded-md bg-[#ECFDF3] px-2 py-0.5 text-[10px] font-medium text-[#16A34A]">
                        {msg.actionBadge}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Input chat (dalam pengembangan, nonaktif) */}
          <div className="mt-4 flex min-w-0 items-center gap-2">
            <div
              aria-disabled="true"
              className="flex h-11 min-w-0 flex-1 cursor-not-allowed select-none items-center justify-between gap-2 rounded-full border border-[#DCE6F7] bg-[#F4F7FC] px-3.5 text-xs text-[#64708A]"
            >
              <span className="min-w-0 truncate">
                Chat web langsung
              </span>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-[#E8F2FF] px-2 py-0.5 text-[10px] font-bold text-[#1545AB]">
                Segera Hadir
              </span>
            </div>
            <button
              type="button"
              disabled
              title="Fitur input suara web segera hadir"
              className="btn-grad flex size-10 shrink-0 cursor-not-allowed items-center justify-center rounded-full opacity-75"
            >
              <Mic className="size-4" />
            </button>
          </div>
        </section>

        {/* Aktivitas Terbaru */}
        <section className="sabda-card flex flex-col p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Zap className="size-4 text-[#1545AB]" />
              <h3 className="font-heading text-sm font-bold text-[#0B1F4B]">
                Aktivitas Terbaru
              </h3>
            </div>
            <Link
              href="/dashboard/history"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1545AB] hover:underline"
            >
              Lihat Semua
            </Link>
          </div>

          {activities.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#DCE6F7] bg-[#F8FAFF] px-4 py-8 text-center">
              <Zap className="mb-2 size-6 text-[#94A3B8]" />
              <p className="text-xs font-semibold text-[#0B1F4B]">
                Belum ada aktivitas tercatat
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#64708A]">
                Aktivitas lampu dan sensor dari PostgreSQL akan muncul otomatis di sini.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {activities.slice(0, 5).map((act) => {
                const categoryLabel =
                  act.category === "voice"
                    ? "Suara AI"
                    : act.category === "lamp"
                      ? "Kontrol Lampu"
                      : act.category === "sensor"
                        ? "Sensor DHT22"
                        : act.category === "connection"
                          ? "Koneksi"
                          : "Sistem";
                return (
                  <li
                    key={act.id}
                    className="flex items-start gap-2.5 rounded-xl border border-[#E6EEF9] bg-[#F9FBFF] p-3 transition-colors hover:border-[#CFE0F8] hover:bg-[#F3F8FF]"
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl",
                        act.category === "lamp" && "bg-[#FFFBEB] text-[#D97706]",
                        act.category === "voice" && "bg-[#F3F0FF] text-[#7C5CFF]",
                        act.category === "sensor" && "bg-[#ECFEFF] text-[#0891B2]",
                        act.category === "connection" && "bg-[#ECFDF3] text-[#16A34A]",
                        act.category === "system" && "bg-[#EEF4FF] text-[#1545AB]"
                      )}
                    >
                      {act.category === "lamp" && <Lightbulb className="size-4" />}
                      {act.category === "voice" && <Bot className="size-4" />}
                      {act.category === "sensor" && <Thermometer className="size-4" />}
                      {act.category === "connection" && <Radio className="size-4" />}
                      {act.category === "system" && <Activity className="size-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold leading-snug text-[#0B1F4B]">
                        {act.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-[11px] font-medium text-[#64708A]">
                          {categoryLabel}
                        </span>
                        <span className="shrink-0 rounded-md border border-[#E4EBF7] bg-white px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[#4B587A]">
                          {formatTimeShort(act.timestamp)} WIB
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Ringkasan 2 Perangkat */}
        <section className="sabda-card flex flex-col p-5">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu className="size-4 text-[#1D5FFF]" />
              <h3 className="font-heading text-sm font-bold text-[#0B1F4B]">
                Ringkasan Perangkat
              </h3>
            </div>
            <Link
              href="/dashboard/devices"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D5FFF] hover:underline"
            >
              Detail
            </Link>
          </div>

          <div className="flex flex-1 flex-col gap-3">
            {devices.map((dev) => (
              <div
                key={dev.id}
                className="flex flex-1 flex-col justify-between rounded-xl border border-[#E4E9F2] bg-[#F7F9FC] p-3.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#0B1F4B]">{dev.name}</p>
                    <StatusBadge
                      variant={
                        dev.connectionStatus === "offline"
                          ? "danger"
                          : dev.connectionStatus === "online"
                            ? "success"
                            : "simulasi"
                      }
                      className="text-[10px]"
                    >
                      {dev.connectionStatus === "offline"
                        ? "Terputus"
                        : dev.connectionStatus === "online"
                          ? !isSimulated && backendConnected
                            ? "Online"
                            : "Online (Demo)"
                          : !isSimulated && backendConnected
                            ? "Standby"
                            : "Standby (Demo)"}
                    </StatusBadge>
                  </div>
                  <p className="mt-1 text-[11px] text-[#64708A]">{dev.role}</p>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 border-t border-[#E4E9F2] pt-2 text-[11px] text-[#64708A]">
                  {dev.firmware ? (
                    <span>
                      Firmware:{" "}
                      <strong className="font-medium text-[#0B1F4B]">
                        {dev.firmware}
                      </strong>
                    </span>
                  ) : (
                    <span>{dev.type}</span>
                  )}
                  {dev.reportsTelemetry ? (
                    <span className="font-medium text-[#0B1F4B]">
                      {latestSensor.rssi} dBm | {formatUptime(latestSensor.uptime_s)}
                    </span>
                  ) : (
                    <span className="font-medium text-[#7C5CFF]">
                      Xiaozhi MCP Bridge
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <p className="mt-3 text-[11px] text-[#64708A]">
            {nowMs ? formatUpdatedSecondsAgo(lastUpdatedMs, nowMs) : "Menyinkronkan..."} | Polling 5 detik
          </p>
        </section>
      </div>
    </div>
  );
}
