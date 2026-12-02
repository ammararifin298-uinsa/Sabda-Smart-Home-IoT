"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Cpu,
  Info,
  Mic,
  Radio,
  SlidersHorizontal,
} from "lucide-react";
import { useDeviceState } from "@/hooks/use-device-state";
import { usePageLoading } from "@/hooks/use-page-loading";
import { DashboardPageSkeleton } from "@/components/ui/page-states";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataModeBadge } from "@/components/ui/data-mode-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDateTimeFull } from "@/lib/time";
import type { DeviceExtended } from "@/types/sabda";

export default function DeviceManagementPage() {
  const isLoading = usePageLoading(600);
  const { devices, isSimulated, backendConnected } = useDeviceState();
  const isLive = !isSimulated && backendConnected;
  const [selectedDevice, setSelectedDevice] = useState<DeviceExtended | null>(
    null
  );

  if (isLoading) {
    return <DashboardPageSkeleton cards={2} />;
  }

  return (
    <div className="stagger space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-xl font-bold text-[#0B1F4B]">
              Manajemen Perangkat SABDA
            </h2>
            <DataModeBadge />
          </div>
          <p className="mt-1 text-sm text-[#64708A]">
            Arsitektur dua perangkat aktual: ESP32-S3 sebagai asisten suara
            Xiaozhi dan ESP32 V1 sebagai IoT node sumber data dashboard.
          </p>
        </div>
      </div>

      {/* 2 Device Cards */}
      <div className="stagger grid grid-cols-1 gap-6 lg:grid-cols-2">
        {devices.map((dev) => {
          const isVoice = !dev.reportsTelemetry;
          return (
            <article
              key={dev.id}
              className="sabda-card p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div
                      className={
                        isVoice
                          ? "flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#F3F0FF] text-[#7C5CFF]"
                          : "flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#EEF4FF] text-[#1D5FFF]"
                      }
                    >
                      {isVoice ? (
                        <Mic className="size-6" />
                      ) : (
                        <Cpu className="size-6" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-heading text-lg font-bold text-[#0B1F4B]">
                        {dev.name}
                      </h3>
                      <p className="text-xs font-medium text-[#64708A]">
                        {dev.type}, {dev.role}
                      </p>
                    </div>
                  </div>

                  <StatusBadge
                    variant={
                      dev.connectionStatus === "offline"
                        ? "danger"
                        : dev.connectionStatus === "online"
                          ? "success"
                          : "simulasi"
                    }
                    dot
                  >
                    {dev.connectionStatus === "offline"
                      ? "Terputus"
                      : dev.connectionStatus === "online"
                        ? isLive
                          ? "Online"
                          : "Online (Demo)"
                        : isLive
                          ? "Standby"
                          : "Standby (Demo)"}
                  </StatusBadge>
                </div>

                {/* Telemetry Notice (uniform height & unified blue style) */}
                <div className="mt-4 flex min-h-[64px] items-center gap-2.5 rounded-xl border border-[#CFE0F8] bg-[#F5F9FF] p-3.5 text-xs text-[#0B1F4B]">
                  <Info className="size-4 shrink-0 text-[#1545AB]" />
                  <p className="leading-relaxed">{dev.notes}</p>
                </div>

                {/* Key Metadata */}
                <dl className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-5 sm:gap-3 text-xs">
                  {dev.firmware ? (
                    <div className="rounded-xl border border-[#E4E9F2] bg-[#F7F9FC] p-3">
                      <dt className="text-[#64708A]">Versi Firmware</dt>
                      <dd className="mt-1 font-semibold text-[#0B1F4B]">
                        {dev.firmware}
                      </dd>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[#E4E9F2] bg-[#F7F9FC] p-3">
                      <dt className="text-[#64708A]">Tipe Perangkat</dt>
                      <dd className="mt-1 font-semibold text-[#0B1F4B]">
                        {dev.type}
                      </dd>
                    </div>
                  )}
                  <div className="rounded-xl border border-[#E4E9F2] bg-[#F7F9FC] p-3">
                    <dt className="text-[#64708A]">
                      {dev.reportsTelemetry ? "Terakhir Terlihat" : "Status Jaringan Lokal"}
                    </dt>
                    <dd className="mt-1 font-semibold text-[#0B1F4B]">
                      {dev.reportsTelemetry
                        ? dev.lastSeen
                          ? `${formatDateTimeFull(dev.lastSeen)} WIB`
                          : "Menunggu telemetri"
                        : dev.connectivity}
                    </dd>
                  </div>
                </dl>

                {/* Capabilities */}
                <div className="mt-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#64708A]">
                    Kapabilitas Perangkat
                  </p>
                  <ul className="mt-2.5 space-y-1.5">
                    {dev.capabilities.map((cap) => (
                      <li
                        key={cap}
                        className="flex items-center gap-2 text-xs text-[#0B1F4B]"
                      >
                        <CheckCircle2 className="size-3.5 shrink-0 text-[#16A34A]" />
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#E4E9F2] pt-4">
                <span className="font-mono text-xs text-[#64708A]">
                  ID: {dev.id}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedDevice(dev)}
                  className="rounded-[10px] border-[#E4E9F2] text-xs font-semibold text-[#0B1F4B] hover:border-[#1D5FFF] hover:text-[#1D5FFF]"
                >
                  <SlidersHorizontal className="mr-1.5 size-3.5" />
                  Detail Perangkat
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Architecture Summary Card */}
      <section className="sabda-card p-5">
        <div className="flex items-center gap-2 mb-2">
          <Radio className="size-4 text-[#1D5FFF]" />
          <h3 className="font-heading text-sm font-bold text-[#0B1F4B]">
            Alur Komunikasi Dua Perangkat
          </h3>
        </div>
        <p className="text-xs leading-relaxed text-[#64708A]">
          Jalur suara: pengguna berbicara ke <strong className="text-[#0B1F4B]">ESP32-S3 SABDA</strong>{" "}
          (Xiaozhi), diteruskan lewat MCP / WebSocket ke{" "}
          <strong className="text-[#0B1F4B]">ESP32 V1</strong>. Jalur data
          dashboard: <strong className="text-[#0B1F4B]">ESP32 V1</strong>{" "}
          mengirim telemetri sensor DHT22 dan status 3 lampu secara periodik
          tiap 5 detik. Tidak ada IP atau spesifikasi perangkat keras yang
          dikarang pada tampilan ini.
        </p>
      </section>

      {/* Device Detail Pop-up (Centered Dialog) */}
      <Dialog
        open={selectedDevice !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedDevice(null);
        }}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-w-md rounded-2xl border-[#DCE8FA] bg-white p-0 overflow-hidden shadow-xl">
          {selectedDevice && (
            <div className="flex max-h-[85vh] flex-col">
              <DialogHeader className="border-b border-[#E4E9F2] px-5 py-4 text-left">
                <div className="mb-2 flex flex-wrap items-center gap-2 pr-6">
                  <DataModeBadge />
                  <StatusBadge
                    variant={
                      selectedDevice.reportsTelemetry ? "success" : "neutral"
                    }
                  >
                    {selectedDevice.reportsTelemetry
                      ? "Pengirim Telemetri"
                      : "Non-Telemetri"}
                  </StatusBadge>
                </div>
                <DialogTitle className="font-heading text-lg font-bold text-[#0B1F4B]">
                  {selectedDevice.name}
                </DialogTitle>
                <DialogDescription className="text-xs text-[#64708A]">
                  {selectedDevice.type}, {selectedDevice.role}
                </DialogDescription>
              </DialogHeader>

              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-xs">
                <dl className="space-y-3">
                  <div className="flex items-start justify-between gap-4 border-b border-[#E4E9F2] pb-2.5">
                    <dt className="shrink-0 text-[#64708A]">Device ID</dt>
                    <dd className="text-right font-mono font-semibold text-[#0B1F4B]">
                      {selectedDevice.id}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4 border-b border-[#E4E9F2] pb-2.5">
                    <dt className="shrink-0 text-[#64708A]">Tipe Hardware</dt>
                    <dd className="text-right font-semibold text-[#0B1F4B]">
                      {selectedDevice.type}
                    </dd>
                  </div>
                  {selectedDevice.firmware && (
                    <div className="flex items-start justify-between gap-4 border-b border-[#E4E9F2] pb-2.5">
                      <dt className="shrink-0 text-[#64708A]">Versi Firmware</dt>
                      <dd className="text-right font-semibold text-[#0B1F4B]">
                        {selectedDevice.firmware}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-4 border-b border-[#E4E9F2] pb-2.5">
                    <dt className="shrink-0 text-[#64708A]">Jalur Koneksi</dt>
                    <dd className="text-right font-medium text-[#0B1F4B]">
                      {selectedDevice.connectivity}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4 border-b border-[#E4E9F2] pb-2.5">
                    <dt className="shrink-0 text-[#64708A]">Telemetri ke Backend</dt>
                    <dd className="text-right font-semibold text-[#0B1F4B]">
                      {selectedDevice.reportsTelemetry ? "Ya (tiap 5 detik)" : "Tidak"}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="shrink-0 text-[#64708A]">Terakhir Terlihat</dt>
                    <dd className="text-right font-medium text-[#0B1F4B]">
                      {selectedDevice.lastSeen
                        ? `${formatDateTimeFull(selectedDevice.lastSeen)} WIB`
                        : "Belum tercatat"}
                    </dd>
                  </div>
                </dl>

                <div className="rounded-xl border border-[#DCE8FA] bg-[#F5F9FF] p-3.5">
                  <p className="font-semibold text-[#0B1F4B]">
                    Catatan Arsitektur
                  </p>
                  <p className="mt-1 leading-relaxed text-[#64708A]">
                    {selectedDevice.notes}
                  </p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
