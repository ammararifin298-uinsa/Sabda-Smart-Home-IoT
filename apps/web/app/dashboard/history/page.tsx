"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Bot,
  Calendar,
  Clock,
  Lightbulb,
  Radio,
  Search,
  Thermometer,
} from "lucide-react";
import { useDeviceState } from "@/hooks/use-device-state";
import { usePageLoading } from "@/hooks/use-page-loading";
import {
  DashboardPageSkeleton,
  EmptyStateCard,
} from "@/components/ui/page-states";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataModeBadge } from "@/components/ui/data-mode-badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDateTimeFull, formatTimeShort } from "@/lib/time";
import type { ActivityCategory, ActivityEvent } from "@/types/sabda";
import { cn } from "@/lib/utils";

const CATEGORIES: {
  value: ActivityCategory | "all";
  label: string;
  mobileLabel: string;
}[] = [
  { value: "all", label: "Semua", mobileLabel: "Semua" },
  { value: "sensor", label: "Sensor", mobileLabel: "Sensor" },
  { value: "lamp", label: "Lampu", mobileLabel: "Lampu" },
  { value: "voice", label: "Perintah suara", mobileLabel: "Suara" },
  { value: "connection", label: "Koneksi perangkat", mobileLabel: "Koneksi" },
  { value: "system", label: "Sistem", mobileLabel: "Sistem" },
];

const CATEGORY_LABEL_MAP: Record<ActivityCategory, string> = {
  sensor: "Sensor",
  lamp: "Lampu",
  voice: "Perintah suara",
  connection: "Koneksi perangkat",
  system: "Sistem",
};

function formatActivityDetail(detail?: string): string | null {
  if (!detail) return null;
  if (detail.trim().startsWith("{")) {
    try {
      const obj = JSON.parse(detail) as Record<string, boolean>;
      const labels: Record<string, string> = {
        ruang_tamu: "Ruang Tamu",
        kamar: "Kamar",
        dapur: "Dapur",
      };
      return Object.entries(obj)
        .map(([k, v]) => `${labels[k] ?? k}: ${v ? "ON" : "OFF"}`)
        .join(" | ");
    } catch {
      return detail;
    }
  }
  return detail;
}

export default function ActivityHistoryPage() {
  const isLoading = usePageLoading(600);
  const { activities } = useDeviceState();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [category, setCategory] = useState<ActivityCategory | "all">("all");
  const [dateFilter, setDateFilter] = useState<string>("");
  const [visibleCount, setVisibleCount] = useState(30);
  const [selectedActivity, setSelectedActivity] = useState<ActivityEvent | null>(
    null
  );

  // Reset pagination ketika filter berubah
  useEffect(() => {
    setVisibleCount(30);
  }, [category, dateFilter, debouncedQuery]);

  // Debounce pencarian 250 ms
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim().toLowerCase());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const filteredActivities = useMemo(() => {
    return activities.filter((act) => {
      if (category !== "all" && act.category !== category) return false;
      if (dateFilter) {
        const actDate = act.timestamp.slice(0, 10);
        if (actDate !== dateFilter) return false;
      }
      if (debouncedQuery) {
        const haystack = `${act.title} ${act.detail ?? ""} ${act.device_id ?? ""}`.toLowerCase();
        if (!haystack.includes(debouncedQuery)) return false;
      }
      return true;
    });
  }, [activities, category, dateFilter, debouncedQuery]);

  if (isLoading) {
    return <DashboardPageSkeleton cards={2} />;
  }

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedQuery("");
    setCategory("all");
    setDateFilter("");
  };

  return (
    <div className="stagger space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-xl font-bold text-[#0B1F4B]">
              Riwayat Aktivitas Sistem
            </h2>
            <DataModeBadge />
          </div>
          <p className="mt-1 text-sm text-[#64708A]">
            Menampilkan {filteredActivities.length} dari {activities.length}{" "}
            aktivitas tercatat. Klik item untuk melihat detail lengkap.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="sabda-card p-4 space-y-4">
        <div className="stagger grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-8">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#64708A]" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari aktivitas atau ruangan..."
              aria-label="Cari aktivitas"
              className="h-10 rounded-[10px] border-[#E4E9F2] bg-white pl-9 text-xs sm:text-sm"
            />
          </div>

          <div className="relative md:col-span-4">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#64708A]" />
            <Input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter tanggal aktivitas"
              className="h-10 rounded-[10px] border-[#E4E9F2] bg-white pl-9 text-xs sm:text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setCategory(cat.value)}
              className={cn(
                "whitespace-nowrap rounded-full border px-2.5 py-1.5 text-center text-xs font-medium transition-colors sm:px-3",
                category === cat.value
                  ? "border-[#1545AB] bg-[#1545AB] text-white"
                  : "border-[#E4E9F2] bg-white text-[#64708A] hover:border-[#CBD7EC] hover:text-[#0B1F4B]"
              )}
            >
              <span className="sm:hidden">{cat.mobileLabel}</span>
              <span className="hidden sm:inline">{cat.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Vertical Timeline */}
      {filteredActivities.length === 0 ? (
        <EmptyStateCard
          title="Tidak ada aktivitas yang cocok"
          description="Coba ubah kata kunci pencarian, kategori, atau tanggal filter untuk menampilkan riwayat aktivitas."
          actionLabel="Reset Semua Filter"
          onAction={resetFilters}
        />
      ) : (
        <div className="sabda-card p-5 sm:p-6">
          <ol className="relative border-l border-[#E4E9F2] ml-4 space-y-5">
            {filteredActivities.slice(0, visibleCount).map((act) => (
              <li key={act.id} className="pl-7 relative">
                <span
                  className={cn(
                    "absolute -left-4 top-0.5 flex size-8 items-center justify-center rounded-full border-2 border-white shadow-xs",
                    act.category === "lamp" && "bg-[#FFFBEB] text-[#D97706]",
                    act.category === "voice" && "bg-[#F3F0FF] text-[#7C5CFF]",
                    act.category === "sensor" && "bg-[#ECFEFF] text-[#06B6D4]",
                    act.category === "connection" && "bg-[#ECFDF3] text-[#16A34A]",
                    act.category === "system" && "bg-[#EEF4FF] text-[#1D5FFF]"
                  )}
                >
                  {act.category === "lamp" && <Lightbulb className="size-3.5" />}
                  {act.category === "voice" && <Bot className="size-3.5" />}
                  {act.category === "sensor" && <Thermometer className="size-3.5" />}
                  {act.category === "connection" && <Radio className="size-3.5" />}
                  {act.category === "system" && <Activity className="size-3.5" />}
                </span>

                <button
                  type="button"
                  onClick={() => setSelectedActivity(act)}
                  className="w-full rounded-xl border border-[#E4E9F2] bg-[#F7F9FC]/60 p-4 text-left transition-colors hover:border-[#CBD7EC] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FFF]/40"
                >
                  <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                    <p className="font-heading text-sm font-semibold leading-snug text-[#0B1F4B]">
                      {act.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge variant="neutral" className="text-[11px]">
                        {CATEGORY_LABEL_MAP[act.category]}
                      </StatusBadge>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#64708A] sm:text-xs">
                        <Clock className="size-3 shrink-0" />
                        {formatDateTimeFull(act.timestamp)} WIB
                      </span>
                    </div>
                  </div>
                  {act.detail && (
                    <p className="mt-2 text-xs leading-relaxed text-[#64708A]">
                      {formatActivityDetail(act.detail)}
                    </p>
                  )}
                </button>
              </li>
            ))}
          </ol>

          {filteredActivities.length > visibleCount && (
            <div className="mt-6 flex justify-center border-t border-[#E4E9F2] pt-5">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 30)}
                className="rounded-xl border border-[#DCE8FA] bg-[#F5F9FF] px-5 py-2.5 text-xs font-semibold text-[#1545AB] transition-colors hover:bg-[#EAF1FF]"
              >
                Tampilkan Lebih Banyak ({filteredActivities.length - visibleCount} tersisa)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Activity Detail Pop-up (Centered Dialog) */}
      <Dialog
        open={selectedActivity !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedActivity(null);
        }}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-w-md rounded-2xl border-[#DCE8FA] bg-white p-0 overflow-hidden shadow-xl">
          {selectedActivity && (
            <div className="flex max-h-[85vh] flex-col">
              <DialogHeader className="border-b border-[#E4E9F2] px-5 py-4 text-left">
                <div className="mb-2 flex flex-wrap items-center gap-2 pr-6">
                  <DataModeBadge />
                  <StatusBadge variant="neutral">
                    {CATEGORY_LABEL_MAP[selectedActivity.category]}
                  </StatusBadge>
                </div>
                <DialogTitle className="font-heading text-base font-bold text-[#0B1F4B]">
                  {selectedActivity.title}
                </DialogTitle>
                <DialogDescription className="text-xs text-[#64708A]">
                  {formatDateTimeFull(selectedActivity.timestamp)} WIB
                </DialogDescription>
              </DialogHeader>

              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-sm">
                <div className="rounded-xl border border-[#DCE8FA] bg-[#F5F9FF] p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#64708A]">
                    Detail Aktivitas
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#0B1F4B]">
                    {selectedActivity.detail
                      ? formatActivityDetail(selectedActivity.detail)
                      : "Tidak ada catatan tambahan."}
                  </p>
                </div>

                <dl className="space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-4 border-b border-[#E4E9F2] pb-2.5">
                    <dt className="shrink-0 text-[#64708A]">ID Event</dt>
                    <dd className="text-right font-mono font-medium text-[#0B1F4B]">
                      {selectedActivity.id}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4 border-b border-[#E4E9F2] pb-2.5">
                    <dt className="shrink-0 text-[#64708A]">Kategori</dt>
                    <dd className="text-right font-medium text-[#0B1F4B]">
                      {CATEGORY_LABEL_MAP[selectedActivity.category]}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4 border-b border-[#E4E9F2] pb-2.5">
                    <dt className="shrink-0 text-[#64708A]">Perangkat Terkait</dt>
                    <dd className="text-right font-mono font-medium text-[#0B1F4B]">
                      {selectedActivity.device_id ?? "Sistem Dashboard"}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="shrink-0 text-[#64708A]">Timestamp ISO</dt>
                    <dd className="text-right font-mono text-[11px] text-[#64708A] break-all">
                      {selectedActivity.timestamp}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
