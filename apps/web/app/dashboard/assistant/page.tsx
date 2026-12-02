"use client";

import { useState } from "react";
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Cpu,
  Lightbulb,
  Mic,
  Play,
  Radio,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import { useDeviceState } from "@/hooks/use-device-state";
import { usePageLoading } from "@/hooks/use-page-loading";
import { DashboardPageSkeleton } from "@/components/ui/page-states";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataModeBadge } from "@/components/ui/data-mode-badge";
import { SoundBars } from "@/components/ui/motion-kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PROMPT_SUGGESTIONS } from "@/data/demo-assistant";
import { LAMP_LABELS } from "@/data/lamps-config";
import { formatDateTimeFull, formatTimeShort } from "@/lib/time";
import type { LampKey } from "@/types/sabda";
import { cn } from "@/lib/utils";

const VOICE_FLOW_STEPS = [
  {
    step: "01",
    title: "Perintah Suara (ESP32-S3)",
    desc: "Mikrofon pada perangkat SABDA menangkap ucapan pengguna.",
  },
  {
    step: "02",
    title: "Proses Intent (Cloud Xiaozhi)",
    desc: "Xiaozhi memetakan ucapan ke fungsi set_lampu atau baca_suhu.",
  },
  {
    step: "03",
    title: "Eksekusi MCP (ESP32 V1)",
    desc: "ESP32 V1 menyalakan lampu LED melalui GPIO atau membaca DHT22.",
  },
  {
    step: "04",
    title: "Sinkron ke Dashboard",
    desc: "ESP32 V1 mengirim telemetri perubahan langsung ke gateway.",
  },
];

export default function AiAssistantPage() {
  const isLoading = usePageLoading(600);
  const {
    chatMessages,
    hasLiveVoiceChats,
    assistantSession,
    lamps,
    pendingLamps,
    isSimulated,
    backendConnected,
    simulateVoiceCommand,
  } = useDeviceState();

  const [mockDraft, setMockDraft] = useState("");
  const [demoCycleIndex, setDemoCycleIndex] = useState(0);

  if (isLoading) {
    return <DashboardPageSkeleton cards={3} />;
  }

  const anyPending = Object.values(pendingLamps).some(Boolean);
  const isLiveEsp = !isSimulated && backendConnected;

  const handleDemoVoiceCommand = () => {
    const cycle: LampKey[] = ["kamar", "dapur", "ruang_tamu"];
    const targetLamp = cycle[demoCycleIndex % cycle.length];
    const nextState = !lamps[targetLamp];
    const label = LAMP_LABELS[targetLamp];

    simulateVoiceCommand({
      promptText: `Sabda, ${nextState ? "nyalakan" : "matikan"} lampu ${label.toLowerCase()}.`,
      actionType: "lamp",
      lamp: targetLamp,
      nyala: nextState,
    });
    setDemoCycleIndex((i) => i + 1);
  };

  return (
    <div className="stagger space-y-6">
      {/* Executive Header Card (inspired by clean product layout) */}
      <section className="sabda-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="h-1 w-9 rounded-full bg-[#1D5FFF]" />
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-heading text-xl font-extrabold text-[#0B1F4B] sm:text-2xl">
                Asisten Suara SABDA (Xiaozhi)
              </h2>
              <DataModeBadge />
            </div>
            <p className="max-w-2xl text-sm text-[#64708A]">
              {isLiveEsp
                ? "Memantau riwayat perintah suara dari perangkat SABDA ESP32-S3 (Xiaozhi) yang terhubung langsung ke kontrol 3 lampu LED dan sensor DHT22 pada ESP32 V1."
                : "Mode Demo aktif. Gunakan tombol simulasi di bawah untuk menguji alur perintah suara ke 3 lampu LED dan sensor DHT22 secara lokal."}
            </p>
          </div>

          {!isLiveEsp && (
            <div className="flex w-full sm:w-auto items-center gap-2.5">
              <Button
                disabled={anyPending}
                onClick={handleDemoVoiceCommand}
                className="btn-grad h-10 w-full sm:w-auto rounded-full px-5 text-xs font-semibold"
              >
                <Play className="mr-1.5 size-3.5" />
                Simulasikan Perintah Suara
              </Button>
            </div>
          )}
        </div>

        {/* Clean Permanent Notice Strip */}
        <div
          role="status"
          className="mt-4 flex flex-col gap-2 rounded-xl border border-[#CFE0F8] bg-[#F5F9FF] px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-4"
        >
          <div className="flex items-start gap-2 text-[#0B1F4B] sm:items-center">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-[#1545AB] sm:mt-0" />
            <span className="font-semibold leading-snug text-[#0B1F4B]">
              {hasLiveVoiceChats
                ? "Riwayat perintah suara Xiaozhi (lampu dan suhu) aktif."
                : "Riwayat otomatis menangkap perintah lampu dan suhu dari Xiaozhi."}
            </span>
            <span className="hidden text-[#64708A] md:inline">
              Pertanyaan umum di luar kontrol perangkat serta chat langsung lewat web sedang dalam pengembangan.
            </span>
          </div>
          <StatusBadge
            variant={hasLiveVoiceChats ? "live" : "neutral"}
            dot={hasLiveVoiceChats}
            className="w-fit shrink-0 text-[10px]"
          >
            {hasLiveVoiceChats ? "Live Xiaozhi" : "Dalam Pengembangan"}
          </StatusBadge>
        </div>
      </section>

      {/* 3 Compact Capability Summary Cards */}
      <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="sabda-card flex items-center gap-3.5 p-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl tint-violet">
            <Mic className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#64708A]">Perangkat Suara</p>
            <p className="truncate font-heading text-base font-bold text-[#0B1F4B]">
              SABDA (ESP32-S3)
            </p>
          </div>
        </div>

        <div className="sabda-card flex items-center gap-3.5 p-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl tint-blue">
            <Cpu className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#64708A]">Fungsi MCP Aktif</p>
            <p className="truncate font-heading text-base font-bold text-[#0B1F4B]">
              set_lampu dan baca_suhu
            </p>
          </div>
        </div>

        <div className="sabda-card flex items-center gap-3.5 p-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl tint-green">
            <Lightbulb className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#64708A]">Target Eksekusi Lampu</p>
            <p className="truncate font-heading text-base font-bold text-[#0B1F4B]">
              {isLiveEsp ? "ESP32 V1 (Live)" : "ESP32 V1 (Simulasi)"}
            </p>
          </div>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Left 8 Cols: Conversation Thread + Quick Prompt Chips */}
        <section className="sabda-card flex flex-col overflow-hidden xl:col-span-8">
          <div className="flex items-center justify-between gap-3 border-b border-[#E4EBF7] px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-2xl tint-blue">
                <Bot className="size-5" />
              </div>
              <div>
                <h3 className="font-heading text-base font-bold text-[#0B1F4B]">
                  {hasLiveVoiceChats
                    ? "Riwayat Percakapan Suara (Xiaozhi)"
                    : "Riwayat Percakapan"}
                </h3>
                <p className="text-xs text-[#64708A]">
                  {isLiveEsp
                    ? "Menampilkan log perintah suara dari perangkat fisik SABDA ESP32-S3 secara otomatis."
                    : "Klik saran prompt di bawah untuk menguji aksi set_lampu dan baca_suhu."}
                </p>
              </div>
            </div>
            <SoundBars className="hidden text-[#1D5FFF] sm:inline-flex" height={18} bars={5} />
          </div>

          {/* Messages */}
          <div className="min-h-[320px] max-h-[480px] space-y-4 overflow-y-auto bg-[#F9FBFF]/60 p-4 sm:p-5">
            {chatMessages.map((msg) => {
              const isBot = msg.sender === "sabda";
              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex items-start gap-3",
                    !isBot && "flex-row-reverse"
                  )}
                >
                  <div
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full",
                      isBot
                        ? "bg-[#EEF4FF] text-[#1D5FFF]"
                        : "bg-[#F3F0FF] text-[#7C5CFF]"
                    )}
                  >
                    {isBot ? <Bot className="size-4" /> : <User className="size-4" />}
                  </div>

                  <div
                    className={cn(
                      "max-w-[82%] rounded-2xl border px-4 py-3 text-sm leading-relaxed shadow-2xs",
                      isBot
                        ? "border-[#DCE8FF] bg-white text-[#0B1F4B]"
                        : "border-[#D6E4FF] bg-[#EEF4FF] text-[#0B1F4B]"
                    )}
                  >
                    <div className="mb-1 flex items-center justify-between gap-4">
                      <span className="text-xs font-bold text-[#0B1F4B]">
                        {isBot ? "SABDA" : "Pengguna"}
                      </span>
                      <span className="text-[11px] text-[#64708A]">
                        {formatTimeShort(msg.timestamp)} WIB
                      </span>
                    </div>
                    <p className="text-[13px]">{msg.text}</p>
                    {msg.actionBadge && (
                      <div className="mt-2">
                        <StatusBadge variant="success" className="text-[10px]">
                          <CheckCircle2 className="size-3" />
                          {msg.actionBadge}
                        </StatusBadge>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Voice Command Strip: Dalam Pengembangan (disabled) saat Live, aktif saat Demo */}
          <div className="border-t border-[#E4EBF7] bg-white px-5 py-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#64708A]">
                {isLiveEsp
                  ? "Perintah Cepat via Web (Dalam Pengembangan)"
                  : "Uji Cepat Perintah Suara (Mode Demo)"}
              </p>
              {isLiveEsp && (
                <StatusBadge variant="neutral" className="text-[10px]">
                  Dalam Pengembangan
                </StatusBadge>
              )}
            </div>
            <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2 sm:flex sm:flex-wrap">
              {PROMPT_SUGGESTIONS.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  disabled={isLiveEsp || (anyPending && chip.actionType === "lamp")}
                  onClick={() =>
                    simulateVoiceCommand({
                      promptText: `Sabda, ${chip.label.toLowerCase()}`,
                      actionType: chip.actionType,
                      lamp: chip.lamp,
                      nyala: chip.nyala,
                    })
                  }
                  className={
                    isLiveEsp
                      ? "inline-flex w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border border-[#E4EBF7] bg-[#F4F7FC] px-2.5 py-2 text-center text-[11px] font-medium leading-snug text-[#8591AD] opacity-75 sm:w-auto sm:justify-start sm:rounded-full sm:px-3.5 sm:py-1.5 sm:text-left sm:text-xs"
                      : "inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#DCE6F7] bg-[#F7FAFF] px-2.5 py-2 text-center text-[11px] font-semibold leading-snug text-[#0B1F4B] transition-all hover:-translate-y-0.5 hover:border-[#1D5FFF] hover:bg-white hover:text-[#1D5FFF] disabled:opacity-50 sm:w-auto sm:justify-start sm:rounded-full sm:px-3.5 sm:py-1.5 sm:text-left sm:text-xs"
                  }
                >
                  <Sparkles className="size-3.5 shrink-0 text-[#7C5CFF]" />
                  <span>{chip.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Input Bar (Dalam Pengembangan - nonaktif total) */}
          <div className="border-t border-[#E4EBF7] bg-[#F7F9FC] px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Input
                  value={mockDraft}
                  onChange={(e) => setMockDraft(e.target.value)}
                  placeholder="Chat web dalam pengembangan"
                  disabled
                  aria-label="Chat web dalam pengembangan"
                  className="h-10 cursor-not-allowed rounded-full border-[#DCE6F7] bg-[#EEF3FA] px-3.5 pr-3.5 sm:px-4 sm:pr-36 text-xs text-[#64708A]"
                />
                <span className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-full border border-[#CFE0F8] bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#1545AB] sm:inline-flex">
                  Dalam Pengembangan
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled
                title="Mikrofon web sedang dalam pengembangan"
                aria-label="Mikrofon web sedang dalam pengembangan"
                className="size-10 shrink-0 cursor-not-allowed rounded-full border-[#DCE6F7] bg-[#EEF3FA] opacity-70"
              >
                <Mic className="size-4 text-[#64708A]" />
              </Button>
              <Button
                type="button"
                size="icon"
                disabled
                title="Kirim pesan sedang dalam pengembangan"
                aria-label="Kirim pesan sedang dalam pengembangan"
                className="size-10 shrink-0 cursor-not-allowed rounded-full bg-[#1545AB]/40 text-white"
              >
                <Send className="size-4" />
              </Button>
            </div>
            <p className="mt-2 text-[11px] text-[#64708A]">
              Fitur chat langsung dan mikrofon pada web sedang dalam pengembangan.
              Perintah suara asli untuk lampu dan suhu melalui perangkat SABDA
              ESP32-S3 tetap tercatat otomatis di riwayat atas.
            </p>
          </div>
        </section>

        {/* Right 4 Cols: Voice Flow + Session Metadata */}
        <aside className="space-y-5 xl:col-span-4">
          {/* Voice Architecture Flow */}
          <div className="sabda-card p-5">
            <div className="mb-4 flex items-center gap-2">
              <Radio className="size-4 text-[#1D5FFF]" />
              <h3 className="font-heading text-sm font-bold text-[#0B1F4B]">
                Alur Perintah Suara SABDA
              </h3>
            </div>
            <ol className="space-y-3">
              {VOICE_FLOW_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="flex items-start gap-3 rounded-xl border border-[#E4EBF7] bg-[#F8FAFF] p-3"
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#1D5FFF] font-heading text-[11px] font-bold text-white">
                    {item.step}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0B1F4B]">{item.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[#64708A]">
                      {item.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Informasi Layanan Suara SABDA */}
          <div className="sabda-card p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-sm font-bold text-[#0B1F4B]">
                Informasi Layanan Suara
              </h3>
              <StatusBadge
                variant={isLiveEsp ? "live" : "simulasi"}
                dot={isLiveEsp}
                className="text-[10px]"
              >
                {isLiveEsp ? "Live" : "Demo"}
              </StatusBadge>
            </div>

            <dl className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-[#E4EBF7] pb-2">
                <dt className="text-[#64708A]">Perangkat Suara</dt>
                <dd className="font-semibold text-[#0B1F4B]">
                  SABDA (ESP32-S3)
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#E4EBF7] pb-2">
                <dt className="text-[#64708A]">Protokol Kontrol</dt>
                <dd className="font-semibold text-[#0B1F4B]">
                  Xiaozhi MCP / WebSocket
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#E4EBF7] pb-2">
                <dt className="text-[#64708A]">Target Node IoT</dt>
                <dd className="font-semibold text-[#0B1F4B]">
                  ESP32 V1 (3 LED + DHT22)
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#E4EBF7] pb-2">
                <dt className="text-[#64708A]">Bahasa Pengenalan</dt>
                <dd className="font-semibold text-[#0B1F4B]">
                  Bahasa Indonesia
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#64708A]">Status Layanan AI</dt>
                <dd>
                  <StatusBadge variant={isLiveEsp ? "success" : "simulasi"} dot>
                    {isLiveEsp ? "Aktif (Live)" : "Aktif (Demo)"}
                  </StatusBadge>
                </dd>
              </div>
            </dl>
          </div>

          {/* Panduan Perintah Suara Didukung */}
          <div className="sabda-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-sm font-bold text-[#0B1F4B]">
                Contoh Ucapan ke SABDA
              </h3>
              <StatusBadge variant="neutral" className="text-[10px]">
                4 Perintah
              </StatusBadge>
            </div>
            <ul className="space-y-2 text-xs text-[#4B587A]">
              <li className="rounded-xl border border-[#E4EBF7] bg-[#F8FAFF] px-3 py-2">
                &ldquo;Sabda, nyalakan lampu ruang tamu.&rdquo;
              </li>
              <li className="rounded-xl border border-[#E4EBF7] bg-[#F8FAFF] px-3 py-2">
                &ldquo;Sabda, matikan lampu kamar.&rdquo;
              </li>
              <li className="rounded-xl border border-[#E4EBF7] bg-[#F8FAFF] px-3 py-2">
                &ldquo;Sabda, nyalakan semua lampu.&rdquo;
              </li>
              <li className="rounded-xl border border-[#E4EBF7] bg-[#F8FAFF] px-3 py-2">
                &ldquo;Sabda, berapa suhu dan kelembapan ruangan?&rdquo;
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
