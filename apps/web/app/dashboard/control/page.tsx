"use client";

import { useState } from "react";
import {
  AlertCircle,
  Bed,
  CheckCircle2,
  Clock,
  Lightbulb,
  Loader2,
  Power,
  PowerOff,
  Sofa,
  UtensilsCrossed,
} from "lucide-react";
import { useDeviceState } from "@/hooks/use-device-state";
import { usePageLoading } from "@/hooks/use-page-loading";
import {
  DashboardPageSkeleton,
  EmptyStateCard,
} from "@/components/ui/page-states";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataModeBadge } from "@/components/ui/data-mode-badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LAMP_LABELS, ROOM_METADATA } from "@/data/lamps-config";
import { formatDateTimeFull } from "@/lib/time";
import { cn } from "@/lib/utils";

function RoomGraphicIcon({ name }: { name: "sofa" | "bed" | "utensils" }) {
  if (name === "bed") return <Bed className="size-5" />;
  if (name === "utensils") return <UtensilsCrossed className="size-5" />;
  return <Sofa className="size-5" />;
}

export default function SmartDeviceControlPage() {
  const isLoading = usePageLoading(600);
  const {
    lamps,
    pendingLamps,
    commands,
    activeLampCount,
    toggleLamp,
    toggleAllLamps,
    settings,
  } = useDeviceState();

  const [confirmAction, setConfirmAction] = useState<"on" | "off" | null>(null);

  if (isLoading) {
    return <DashboardPageSkeleton cards={3} />;
  }

  const anyPending = Object.values(pendingLamps).some(Boolean);
  const pendingCount = commands.filter((c) => c.state === "pending").length;
  const ackedCount = commands.filter((c) => c.state === "acked").length;
  const failedCount = commands.filter((c) => c.state === "failed").length;

  const handleConfirmAll = () => {
    if (!confirmAction) return;
    toggleAllLamps(confirmAction === "on");
    setConfirmAction(null);
  };

  return (
    <div className="stagger space-y-6">
      {/* Header + Bulk Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-xl font-bold text-[#0B1F4B]">
              Kontrol Lampu Ruangan
            </h2>
            <DataModeBadge />
            {settings.simulateCommandFailure && (
              <StatusBadge variant="danger">
                Mode Gagal Aktif (Settings)
              </StatusBadge>
            )}
          </div>
          <p className="mt-1 text-sm text-[#64708A]">
            {activeLampCount} dari 3 lampu sedang menyala, Sinkron
            dengan Overview (ESP32 V1).
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
          <Button
            disabled={anyPending}
            onClick={() => setConfirmAction("on")}
            className="rounded-xl btn-grad text-xs sm:text-sm"
          >
            <Power className="mr-1.5 size-4" />
            Nyalakan Semua
          </Button>
          <Button
            variant="outline"
            disabled={anyPending}
            onClick={() => setConfirmAction("off")}
            className="rounded-xl border-[#E4E9F2] bg-white text-xs text-[#0B1F4B] hover:bg-[#F7F9FC] sm:text-sm"
          >
            <PowerOff className="mr-1.5 size-4 text-[#DC2626]" />
            Matikan Semua
          </Button>
        </div>
      </div>

      {/* 3 Room Lamp Cards */}
      <div className="stagger grid grid-cols-1 gap-3.5 sm:gap-5 md:grid-cols-3">
        {ROOM_METADATA.map((room) => {
          const isOn = lamps[room.key];
          const isPending = pendingLamps[room.key];

          return (
            <div
              key={room.key}
              className={cn(
                "p-4 sm:p-6 flex flex-col justify-between transition-all",
                isOn ? "sabda-card-highlighted" : "sabda-card"
              )}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={cn(
                      "flex size-12 items-center justify-center rounded-2xl transition-colors",
                      isOn
                        ? "bg-[#1D5FFF] text-white"
                        : "bg-[#F0F4FA] text-[#64708A]"
                    )}
                  >
                    <RoomGraphicIcon name={room.iconName} />
                  </div>

                  <Switch
                    checked={isOn}
                    disabled={isPending}
                    onCheckedChange={(checked) => toggleLamp(room.key, checked)}
                    aria-label={`Sakelar lampu ${room.label}`}
                  />
                </div>

                <div className="mt-4">
                  <h3 className="font-heading text-lg font-bold text-[#0B1F4B]">
                    {room.label}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#64708A]">
                    {room.subtitle}
                  </p>
                </div>

                {/* Visual lamp status indicator */}
                <div
                  className={cn(
                    "mt-4 flex items-center justify-between rounded-xl border px-3.5 py-2.5",
                    isOn
                      ? "border-[#FDE68A] bg-[#FFFBEB]"
                      : "border-[#E4E9F2] bg-[#F7F9FC]"
                  )}
                >
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B1F4B]">
                    <Lightbulb
                      className={cn(
                        "size-4",
                        isOn ? "text-[#D97706]" : "text-[#94A3B8]"
                      )}
                    />
                    {isPending
                      ? "Menunggu konfirmasi..."
                      : isOn
                        ? "Lampu Menyala"
                        : "Lampu Mati"}
                  </span>

                  {isPending ? (
                    <Loader2 className="size-4 animate-spin text-[#D97706]" />
                  ) : (
                    <StatusBadge variant={isOn ? "success" : "neutral"}>
                      {isOn ? "ON" : "OFF"}
                    </StatusBadge>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E4E9F2] pt-3 text-[11px] text-[#64708A]">
                <span>{room.relayChannel}</span>
                <span className="font-mono">{room.key}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Ringkasan Eksekusi Perintah */}
      <section className="sabda-card p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-heading text-base font-bold text-[#0B1F4B]">
              Ringkasan Eksekusi Perintah
            </h3>
            <p className="text-xs text-[#64708A]">
              Status perintah lampu yang dikirim ke ESP32 V1 dari Dashboard
              maupun Perintah Suara (Xiaozhi).
            </p>
          </div>
          <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            <StatusBadge variant="warning" className="justify-center whitespace-nowrap px-2 py-1 text-[11px] sm:px-2.5 sm:text-xs">
              <Clock className="size-3 shrink-0" />
              Menunggu: {pendingCount}
            </StatusBadge>
            <StatusBadge variant="success" className="justify-center whitespace-nowrap px-2 py-1 text-[11px] sm:px-2.5 sm:text-xs">
              <CheckCircle2 className="size-3 shrink-0" />
              Berhasil: {ackedCount}
            </StatusBadge>
            <StatusBadge variant="danger" className="justify-center whitespace-nowrap px-2 py-1 text-[11px] sm:px-2.5 sm:text-xs">
              <AlertCircle className="size-3 shrink-0" />
              Gagal: {failedCount}
            </StatusBadge>
          </div>
        </div>
      </section>

      {/* Control History Table */}
      <section className="sabda-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E4E9F2] p-5">
          <div>
            <h3 className="font-heading text-base font-bold text-[#0B1F4B]">
              Riwayat Perintah Kontrol
            </h3>
            <p className="text-xs text-[#64708A]">
              Menampilkan {commands.length} perintah terakhir ke ESP32 V1.
            </p>
          </div>
          <DataModeBadge />
        </div>

        {commands.length === 0 ? (
          <div className="p-6">
            <EmptyStateCard
              title="Belum ada perintah kontrol"
              description="Ubah sakelar lampu di atas untuk mengirim perintah ke ESP32 V1."
            />
          </div>
        ) : (
          <>
            {/* Mobile Card List (zero horizontal scroll) */}
            <div className="divide-y divide-[#E4E9F2] md:hidden">
              {commands.slice(0, 15).map((cmd) => (
                <div key={`m-${cmd.id}`} className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex rounded-md border border-[#DCE6F7] bg-[#F4F8FF] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1046A8]">
                        CMD-{String(cmd.id).padStart(4, "0")}
                      </span>
                      <span className="text-xs font-bold text-[#0B1F4B]">
                        {LAMP_LABELS[cmd.lampu]}
                      </span>
                    </div>
                    <StatusBadge
                      dot
                      variant={
                        cmd.state === "acked"
                          ? "success"
                          : cmd.state === "pending"
                            ? "warning"
                            : "danger"
                      }
                      className="text-[10px]"
                    >
                      {cmd.state === "acked"
                        ? "Berhasil"
                        : cmd.state === "pending"
                          ? "Menunggu"
                          : "Gagal"}
                    </StatusBadge>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge
                      variant={cmd.nyala ? "success" : "neutral"}
                      className="text-[10px]"
                    >
                      {cmd.nyala ? "Nyalakan (ON)" : "Matikan (OFF)"}
                    </StatusBadge>
                    <StatusBadge
                      variant={cmd.source === "voice" ? "simulasi" : "live"}
                      className="text-[10px]"
                    >
                      {cmd.source === "voice"
                        ? "Perintah Suara (Xiaozhi)"
                        : "Dashboard"}
                    </StatusBadge>
                  </div>
                  <p className="text-[11px] text-[#64708A]">
                    {formatDateTimeFull(cmd.created_at)} WIB
                  </p>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <Table>
              <TableHeader>
                <TableRow className="bg-[#F7F9FC] hover:bg-[#F7F9FC]">
                  <TableHead className="text-xs font-semibold text-[#64708A]">
                    ID
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-[#64708A]">
                    Ruangan
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-[#64708A]">
                    Target
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-[#64708A]">
                    Sumber
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-[#64708A]">
                    Status
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-[#64708A]">
                    Waktu Dibuat
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {commands.slice(0, 15).map((cmd) => (
                  <TableRow key={cmd.id}>
                    <TableCell className="whitespace-nowrap">
                      <span className="inline-flex rounded-md border border-[#DCE6F7] bg-[#F4F8FF] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#1046A8]">
                        CMD-{String(cmd.id).padStart(4, "0")}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs font-semibold text-[#0B1F4B]">
                      {LAMP_LABELS[cmd.lampu]}
                    </TableCell>
                    <TableCell>
                      <StatusBadge variant={cmd.nyala ? "success" : "neutral"}>
                        {cmd.nyala ? "Nyalakan (ON)" : "Matikan (OFF)"}
                      </StatusBadge>
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        variant={cmd.source === "voice" ? "simulasi" : "live"}
                      >
                        {cmd.source === "voice"
                          ? "Perintah Suara (Xiaozhi)"
                          : "Dashboard"}
                      </StatusBadge>
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        dot
                        variant={
                          cmd.state === "acked"
                            ? "success"
                            : cmd.state === "pending"
                              ? "warning"
                              : "danger"
                        }
                      >
                        {cmd.state === "acked"
                          ? "Berhasil"
                          : cmd.state === "pending"
                            ? "Menunggu"
                            : "Gagal"}
                      </StatusBadge>
                    </TableCell>
                    <TableCell className="text-xs text-[#64708A] whitespace-nowrap">
                      {formatDateTimeFull(cmd.created_at)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          </>
        )}
      </section>

      {/* Confirmation Dialog for Nyalakan Semua / Matikan Semua */}
      <Dialog
        open={confirmAction !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
      >
        <DialogContent className="bg-white sm:max-w-md rounded-2xl border border-[#E4E9F2]">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold text-[#0B1F4B]">
              {confirmAction === "on"
                ? "Nyalakan Semua Lampu?"
                : "Matikan Semua Lampu?"}
            </DialogTitle>
            <DialogDescription className="text-sm text-[#64708A]">
              Tindakan ini akan membuat <strong>3 perintah lampu</strong>{" "}
              (Ruang Tamu, Kamar, dan Dapur) untuk dikirim ke ESP32 V1.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="bg-[#F7F9FC]">
            <Button
              variant="outline"
              onClick={() => setConfirmAction(null)}
              className="rounded-[10px]"
            >
              Batal
            </Button>
            <Button
              onClick={handleConfirmAll}
              className={cn(
                "rounded-[10px] text-white",
                confirmAction === "on"
                  ? "bg-[#1D5FFF] hover:bg-[#174EDB]"
                  : "bg-[#DC2626] hover:bg-[#B91C1C]"
              )}
            >
              {confirmAction === "on"
                ? "Ya, Nyalakan Semua"
                : "Ya, Matikan Semua"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
