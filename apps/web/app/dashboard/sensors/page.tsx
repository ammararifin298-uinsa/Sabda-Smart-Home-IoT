"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  RefreshCw,
  ShieldCheck,
  Thermometer,
  WifiOff,
} from "lucide-react";
import { useDeviceState } from "@/hooks/use-device-state";
import { usePageLoading } from "@/hooks/use-page-loading";
import {
  DashboardPageSkeleton,
  EmptyStateCard,
  ErrorStateCard,
} from "@/components/ui/page-states";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataModeBadge } from "@/components/ui/data-mode-badge";
import { Button } from "@/components/ui/button";
import { SensorChart } from "@/components/sensors/sensor-chart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { generateSensorHistory } from "@/data/demo-sensors";
import { fetchLiveTelemetryHistory } from "@/lib/api/sabda-api";
import { formatDateTimeFull } from "@/lib/time";
import type { SensorRange, SensorReading, SensorStatus } from "@/types/sabda";
import { cn } from "@/lib/utils";

const RANGES: { value: SensorRange; label: string; mobileLabel: string }[] = [
  { value: "1h", label: "1 Jam", mobileLabel: "1 Jam" },
  { value: "6h", label: "6 Jam", mobileLabel: "6 Jam" },
  { value: "24h", label: "24 Jam", mobileLabel: "24 Jam" },
  { value: "7d", label: "7 Hari", mobileLabel: "7 Hari" },
  { value: "30d", label: "30 Hari (+7H)", mobileLabel: "30H (+7H)" },
];

const PAGE_SIZE = 8;

export default function SensorMonitoringPage() {
  const isLoading = usePageLoading(600);
  const {
    latestSensor,
    sensorReadings,
    sensorStatus,
    setSensorStatus,
    retrySensorSync,
    lamps,
    backendConnected,
    isSimulated,
    lastUpdatedMs,
  } = useDeviceState();

  const [range, setRange] = useState<SensorRange>("24h");
  const [liveRangeReadings, setLiveRangeReadings] = useState<SensorReading[] | null>(null);
  const [page, setPage] = useState(1);
  const [simulateEmpty, setSimulateEmpty] = useState(false);

  useEffect(() => {
    if (!backendConnected || range === "24h") {
      setLiveRangeReadings(null);
      return;
    }
    let cancelled = false;
    const apiRange = range === "30d" ? "7d" : range;
    void fetchLiveTelemetryHistory(apiRange)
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

  const rangeReadings = useMemo(() => {
    if (simulateEmpty) return [];
    if (backendConnected) {
      if (range === "24h") return sensorReadings;
      return liveRangeReadings ?? sensorReadings;
    }
    if (range === "1h") return sensorReadings;
    return generateSensorHistory(range, lamps).data;
  }, [backendConnected, range, sensorReadings, liveRangeReadings, lamps, simulateEmpty]);

  const sortedDesc = useMemo(
    () => [...rangeReadings].reverse(),
    [rangeReadings]
  );

  const totalPages = Math.max(1, Math.ceil(sortedDesc.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = sortedDesc.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  if (isLoading) {
    return <DashboardPageSkeleton cards={3} />;
  }

  const healthMeta: Record<
    SensorStatus,
    { label: string; variant: "success" | "warning" | "danger"; desc: string }
  > = {
    ok: {
      label: "Normal",
      variant: "success",
      desc: "Sensor DHT22 pada ESP32 V1 mengirim pembacaan stabil tiap 5 detik.",
    },
    error: {
      label: "Error Pembacaan",
      variant: "warning",
      desc: "Node ESP32 V1 terhubung, namun pembacaan DHT22 mengembalikan status error.",
    },
    disconnected: {
      label: "Terputus",
      variant: "danger",
      desc: "Telemetri dari ESP32 V1 berhenti melebihi ambang 30 detik.",
    },
  };

  return (
    <div className="stagger space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-xl font-bold text-[#0B1F4B]">
              Pemantauan Sensor DHT22
            </h2>
            {sensorStatus !== "ok" && (
              <StatusBadge variant="danger">
                {healthMeta[sensorStatus].label}
              </StatusBadge>
            )}
            <DataModeBadge />
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#64708A] leading-relaxed">
            Sumber data: ESP32 V1 IoT Node. Pembacaan terakhir:{" "}
            <strong className="font-medium text-[#0B1F4B] whitespace-nowrap">
              {formatDateTimeFull(latestSensor.timestamp)} WIB
            </strong>
          </p>
        </div>

        {/* Filter Rentang Waktu (full-width centered di mobile) */}
        <div className="w-full sm:w-auto">
          <div
            className={cn(
              "grid w-full gap-0.5 rounded-[10px] border border-[#E4E9F2] bg-white p-1 sm:inline-flex sm:w-auto sm:gap-1",
              backendConnected ? "grid-cols-4" : "grid-cols-5"
            )}
          >
            {RANGES.filter((r) => !backendConnected || r.value !== "30d").map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => {
                  setRange(r.value);
                  setPage(1);
                }}
                className={cn(
                  "flex items-center justify-center whitespace-nowrap rounded-lg px-1 py-1.5 text-center text-[11px] font-medium transition-colors sm:px-3 sm:text-xs",
                  range === r.value
                    ? "bg-[#1D5FFF] text-white"
                    : "text-[#64708A] hover:text-[#0B1F4B]"
                )}
              >
                <span className="sm:hidden">{r.mobileLabel}</span>
                <span className="hidden sm:inline">{r.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Top 3 KPI + Health Cards (2-col centered on mobile) */}
      <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
        <div className="sabda-card flex flex-col items-center text-center p-4 sm:items-stretch sm:text-left sm:p-5">
          <div className="flex flex-col-reverse items-center gap-1.5 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[11px] sm:text-xs font-medium text-[#64708A]">
              Suhu Saat Ini
            </span>
            <div className="flex size-8 sm:size-9 items-center justify-center rounded-xl bg-[#ECFEFF] text-[#06B6D4]">
              <Thermometer className="size-4" />
            </div>
          </div>
          <p className="mt-2 font-heading text-2xl sm:text-3xl font-bold text-[#0B1F4B]">
            {sensorStatus === "ok" && latestSensor.temperature !== null
              ? `${latestSensor.temperature.toFixed(1)} °C`
              : "-- °C"}
          </p>
          <p className="mt-1 text-[11px] sm:text-xs text-[#64708A]">
            Nyaman: 24.0 - 30.0 °C
          </p>
        </div>

        <div className="sabda-card flex flex-col items-center text-center p-4 sm:items-stretch sm:text-left sm:p-5">
          <div className="flex flex-col-reverse items-center gap-1.5 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[11px] sm:text-xs font-medium text-[#64708A]">
              Kelembapan
            </span>
            <div className="flex size-8 sm:size-9 items-center justify-center rounded-xl bg-[#F3F0FF] text-[#7C5CFF]">
              <Droplets className="size-4" />
            </div>
          </div>
          <p className="mt-2 font-heading text-2xl sm:text-3xl font-bold text-[#0B1F4B]">
            {sensorStatus === "ok" && latestSensor.humidity !== null
              ? `${latestSensor.humidity} %RH`
              : "-- %RH"}
          </p>
          <p className="mt-1 text-[11px] sm:text-xs text-[#64708A]">
            Ideal: 45 - 70 %RH
          </p>
        </div>

        <div className="sabda-card col-span-2 flex flex-col items-center text-center p-4 sm:items-stretch sm:text-left sm:p-5 md:col-span-1">
          <div className="flex items-center justify-center gap-2 sm:justify-between">
            <span className="text-xs font-semibold text-[#0B1F4B] sm:font-medium sm:text-[#64708A]">
              Kesehatan Sensor DHT22
            </span>
            <div className="flex size-8 sm:size-9 items-center justify-center rounded-xl bg-[#ECFDF3] text-[#16A34A]">
              {sensorStatus === "disconnected" ? (
                <WifiOff className="size-4 text-[#DC2626]" />
              ) : (
                <ShieldCheck className="size-4" />
              )}
            </div>
          </div>
          <div className="mt-2 flex items-center justify-center sm:justify-start gap-2">
            <StatusBadge variant={healthMeta[sensorStatus].variant} dot>
              {healthMeta[sensorStatus].label}
            </StatusBadge>
          </div>
          <p className="mt-2 text-xs text-[#64708A]">
            {healthMeta[sensorStatus].desc}
          </p>
          {/* Simulator status switcher (hanya tampil saat mode simulasi) */}
          {isSimulated && (
            <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
              {(["ok", "error", "disconnected"] as SensorStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSensorStatus(st)}
                  className={cn(
                    "rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors",
                    sensorStatus === st
                      ? "border-[#1D5FFF] bg-[#EEF4FF] text-[#1D5FFF]"
                      : "border-[#E4E9F2] bg-white text-[#64708A] hover:text-[#0B1F4B]"
                  )}
                >
                  Uji:{" "}
                  {st === "ok"
                    ? "Normal"
                    : st === "error"
                      ? "Gangguan"
                      : "Terputus"}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Error / Disconnected Banner with Retry */}
      {sensorStatus !== "ok" && (
        <ErrorStateCard
          title={
            sensorStatus === "disconnected"
              ? "Koneksi ESP32 V1 Terputus (Simulasi)"
              : "Gagal Membaca Sensor DHT22 (Simulasi)"
          }
          description={healthMeta[sensorStatus].desc}
          onRetry={retrySensorSync}
          retryLabel="Coba Sinkron Ulang"
        />
      )}

      {/* Two Trend Charts */}
      {simulateEmpty ? (
        <EmptyStateCard
          title="Belum ada data pembacaan sensor"
          description="Tidak ada data simulasi pada rentang waktu yang dipilih. Muat ulang data contoh untuk melihat grafik tren."
          actionLabel="Muat Data Simulasi"
          onAction={() => setSimulateEmpty(false)}
        />
      ) : (
        <div className="stagger grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="sabda-card p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-heading text-base font-bold text-[#0B1F4B]">
                  Tren Suhu Ruangan (°C)
                </h3>
                <p className="text-xs text-[#64708A]">
                  Rentang {RANGES.find((r) => r.value === range)?.label} ,
                  DHT22
                </p>
              </div>
              <StatusBadge variant="neutral">°C</StatusBadge>
            </div>
            <SensorChart
              readings={rangeReadings}
              mode="temperature"
              height={240}
            />
          </section>

          <section className="sabda-card p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-heading text-base font-bold text-[#0B1F4B]">
                  Tren Kelembapan (%RH)
                </h3>
                <p className="text-xs text-[#64708A]">
                  Rentang {RANGES.find((r) => r.value === range)?.label} ,
                  DHT22
                </p>
              </div>
              <StatusBadge variant="simulasi">%RH</StatusBadge>
            </div>
            <SensorChart
              readings={rangeReadings}
              mode="humidity"
              height={240}
            />
          </section>
        </div>
      )}

      {/* Paginated Reading History Table */}
      <section className="sabda-card overflow-hidden">
        <div className="flex items-start justify-between gap-3 border-b border-[#E4E9F2] p-4 sm:items-center sm:p-5">
          <div className="min-w-0">
            <h3 className="font-heading text-base font-bold text-[#0B1F4B]">
              Riwayat Pembacaan Sensor
            </h3>
            <p className="text-xs text-[#64708A]">
              Total {sortedDesc.length} entri pembacaan pada rentang{" "}
              {RANGES.find((r) => r.value === range)?.label}.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 rounded-[10px] px-2.5 text-xs sm:px-3"
              onClick={retrySensorSync}
            >
              <RefreshCw className="mr-1.5 size-3.5" />
              Muat Ulang
            </Button>
          </div>
        </div>

        {pagedRows.length === 0 ? (
          <div className="p-6">
            <EmptyStateCard
              title="Riwayat pembacaan kosong"
              description="Belum ada rekaman sensor DHT22 yang cocok dengan filter saat ini."
              actionLabel="Tampilkan Data Simulasi"
              onAction={() => setSimulateEmpty(false)}
            />
          </div>
        ) : (
          <>
            {/* Mobile Card List (zero horizontal scroll) */}
            <div className="divide-y divide-[#E4E9F2] md:hidden">
              {pagedRows.map((row, idx) => (
                <div key={`m-${row.timestamp}-${idx}`} className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#64708A]">
                      <Clock className="size-3 shrink-0" />
                      {formatDateTimeFull(row.timestamp)}
                    </span>
                    <StatusBadge
                      dot
                      variant={
                        row.status === "ok"
                          ? "success"
                          : row.status === "error"
                            ? "warning"
                            : "danger"
                      }
                      className="text-[10px]"
                    >
                      {row.status === "ok"
                        ? "Normal"
                        : row.status === "error"
                          ? "Gangguan Sensor"
                          : "Terputus"}
                    </StatusBadge>
                  </div>
                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#E6EEF9] bg-[#F8FAFF] p-2.5 text-center">
                    <div>
                      <p className="text-[10px] text-[#64708A]">Suhu</p>
                      <p className="text-xs font-bold text-[#0B1F4B]">
                        {row.temperature !== null
                          ? `${row.temperature.toFixed(1)} °C`
                          : "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#64708A]">Kelembapan</p>
                      <p className="text-xs font-bold text-[#0B1F4B]">
                        {row.humidity !== null ? `${row.humidity} %RH` : "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#64708A]">Sinyal</p>
                      <p className="text-xs font-semibold text-[#4B587A]">
                        {row.rssi} dBm
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#F7F9FC] hover:bg-[#F7F9FC]">
                    <TableHead className="text-xs font-semibold text-[#64708A]">
                      Waktu (WIB)
                    </TableHead>
                    <TableHead className="text-xs font-semibold text-[#64708A]">
                      Perangkat
                    </TableHead>
                    <TableHead className="text-xs font-semibold text-[#64708A]">
                      Suhu
                    </TableHead>
                    <TableHead className="text-xs font-semibold text-[#64708A]">
                      Kelembapan
                    </TableHead>
                    <TableHead className="text-xs font-semibold text-[#64708A]">
                      Sinyal (RSSI)
                    </TableHead>
                    <TableHead className="text-xs font-semibold text-[#64708A]">
                      Status
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagedRows.map((row, idx) => (
                    <TableRow key={`${row.timestamp}-${idx}`}>
                      <TableCell className="text-xs font-medium text-[#0B1F4B] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="size-3.5 text-[#64708A]" />
                          {formatDateTimeFull(row.timestamp)}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs font-medium text-[#0B1F4B]">
                        {row.device_id === "sabda-node-01"
                          ? "ESP32 V1 IoT Node"
                          : row.device_id}
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-[#0B1F4B]">
                        {row.temperature !== null
                          ? `${row.temperature.toFixed(1)} °C`
                          : "-"}
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-[#0B1F4B]">
                        {row.humidity !== null ? `${row.humidity} %RH` : "-"}
                      </TableCell>
                      <TableCell className="text-xs text-[#64708A]">
                        {row.rssi} dBm
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          dot
                          variant={
                            row.status === "ok"
                              ? "success"
                              : row.status === "error"
                                ? "warning"
                                : "danger"
                          }
                        >
                          {row.status === "ok"
                            ? "Normal"
                            : row.status === "error"
                              ? "Gangguan Sensor"
                              : "Terputus"}
                        </StatusBadge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-col items-center gap-3 border-t border-[#E4E9F2] px-4 py-3.5 text-xs text-[#64708A] sm:flex-row sm:justify-between sm:px-5">
              <span>
                Halaman <strong className="text-[#0B1F4B]">{safePage}</strong>{" "}
                dari <strong className="text-[#0B1F4B]">{totalPages}</strong>
              </span>
              <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-9 rounded-[10px] sm:h-8"
                >
                  <ChevronLeft className="mr-1 size-3.5" />
                  Sebelumnya
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-9 rounded-[10px] sm:h-8"
                >
                  Berikutnya
                  <ChevronRight className="ml-1 size-3.5" />
                </Button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
