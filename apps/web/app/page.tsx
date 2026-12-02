"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AudioLines,
  BarChart3,
  CheckCircle2,
  Cpu,
  Droplets,
  Gauge,
  Lightbulb,
  LogIn,
  Menu,
  Mic,
  Monitor,
  ShieldCheck,
  Thermometer,
  Wifi,
  Zap,
} from "lucide-react";
import { SabdaLogo } from "@/components/branding/sabda-logo";
import { Reveal, SoundBars } from "@/components/ui/motion-kit";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { HouseIllustration } from "@/components/dashboard/house-illustration";
import { GallerySlider } from "@/components/landing/gallery-slider";
import {
  RoughHighlight,
  SabdaVoiceLottie,
  VantaHeroBg,
} from "@/components/landing/landing-effects";
import { useAuth } from "@/hooks/use-auth";
import type { LampKey, LampStateMap } from "@/types/sabda";

const NAV_LINKS = [
  { href: "#beranda", label: "Beranda" },
  { href: "#fitur", label: "Fitur" },
  { href: "#cara-kerja", label: "Cara Kerja" },
  { href: "#perangkat", label: "Perangkat" },
  { href: "#pengujian", label: "Pengujian" },
  { href: "#galeri", label: "Galeri" },
  { href: "#tim", label: "Tim" },
];

const HERO_PILLARS = [
  {
    icon: Mic,
    title: "Suara AI Xiaozhi",
    sub: "Perintah set_lampu dan baca_suhu",
    tint: "bg-[#E8F2FF] text-[#1046A8]",
  },
  {
    icon: Lightbulb,
    title: "3 Lampu LED GPIO",
    sub: "Ruang Tamu, Kamar, Dapur",
    tint: "bg-[#FEF6E0] text-[#D97706]",
  },
  {
    icon: Thermometer,
    title: "Sensor DHT22 Live",
    sub: "Polling suhu dan kelembapan 5 dtk",
    tint: "bg-[#E0F7FA] text-[#0891B2]",
  },
  {
    icon: ShieldCheck,
    title: "Akses Keluarga RBAC",
    sub: "Autentikasi Admin Rumah dan Istri",
    tint: "bg-[#ECFDF5] text-[#16A34A]",
  },
];

const STATS = [
  { value: "3", label: "Lampu LED Ruangan", sub: "GPIO 23, GPIO 4, dan GPIO 19" },
  { value: "2", label: "Unit ESP32 Terhubung", sub: "ESP32-S3 Xiaozhi dan ESP32 V1" },
  { value: "5 dtk", label: "Interval Telemetri", sub: "Tersimpan di PostgreSQL 16" },
  { value: "24/7", label: "Monitoring Terpadu", sub: "Riwayat sensor dan kontrol aktif" },
];

const FEATURES = [
  {
    icon: Mic,
    bg: "from-[#eef5ff] to-[#f8fbff] border-[#cfe0f8]",
    iconBg: "bg-[#dbeafe] text-[#1046A8]",
    title: "Interaksi Suara dengan AI",
    desc: "Pengguna berbicara langsung ke perangkat SABDA ESP32-S3 berbasis Xiaozhi untuk kendali rumah tanpa menyentuh sakelar.",
  },
  {
    icon: Lightbulb,
    bg: "from-[#fffbeb] to-[#fffdf5] border-[#fde68a]",
    iconBg: "bg-[#fef3c7] text-[#d97706]",
    title: "Kontrol 3 Lampu Pintar",
    desc: "Kendalikan LED Ruang Tamu, Kamar, dan Dapur melalui suara maupun dashboard web dengan konfirmasi status aktual.",
  },
  {
    icon: Thermometer,
    bg: "from-[#ecfeff] to-[#f7feff] border-[#bae6fd]",
    iconBg: "bg-[#cffafe] text-[#0891b2]",
    title: "Cek Suhu dan Kelembapan",
    desc: "Sensor DHT22 pada ESP32 V1 membaca kondisi lingkungan ruangan secara periodik dan menampilkannya pada grafik Live.",
  },
  {
    icon: BarChart3,
    bg: "from-[#f3f0ff] to-[#faf9ff] border-[#ddd6fe]",
    iconBg: "bg-[#ede9fe] text-[#6d28d9]",
    title: "Integrasi AI, IoT, dan RBAC",
    desc: "Dilengkapi autentikasi PostgreSQL untuk Admin Rumah (Suami) dan Istri serta pencatatan riwayat kontrol ruangan.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "1",
    icon: Mic,
    title: "Pengguna Beri Perintah Suara",
    desc: "Pengguna mengucapkan perintah secara alami ke mikrofon perangkat SABDA ESP32-S3.",
  },
  {
    step: "2",
    icon: Cpu,
    title: "SABDA Proses dengan AI",
    desc: "Firmware Xiaozhi mengenali maksud ucapan dan memetakan ke fungsi set_lampu atau baca_suhu.",
  },
  {
    step: "3",
    icon: Wifi,
    title: "Dikirim ke Perangkat IoT",
    desc: "Perintah diteruskan via MCP ke ESP32 V1 untuk mengatur 3 jalur LED GPIO dan membaca DHT22.",
  },
  {
    step: "4",
    icon: Monitor,
    title: "Lampu dan Dashboard Sinkron",
    desc: "Lampu LED di miniatur rumah menyala/mati dan status terbaru tercatat Live di PostgreSQL.",
  },
];

const TEST_METRICS = [
  {
    icon: AudioLines,
    title: "Akurasi Pengenalan Perintah",
    desc: "Perintah suara bahasa Indonesia dikenali secara akurat oleh Xiaozhi AI pada ESP32-S3.",
  },
  {
    icon: Lightbulb,
    title: "Keberhasilan Kontrol Lampu",
    desc: "3 titik LED (Ruang Tamu, Kamar, Dapur) merespons perintah suara dan sakelar web secara sinkron.",
  },
  {
    icon: Droplets,
    title: "Cek Suhu dan Kelembapan",
    desc: "Pembacaan sensor DHT22 tersimpan ke PostgreSQL dan ditampilkan real-time pada grafik.",
  },
  {
    icon: Gauge,
    title: "Waktu Respons Cepat",
    desc: "Navigasi dashboard instan dengan eksekusi perintah lampu LED cepat melalui jaringan Wi-Fi lokal.",
  },
];

const TEAM_MEMBERS = [
  {
    name: "Erridho Ramadhani Setiawan",
    nim: "09040624085",
    kelas: "H7A.7",
    angkatan: "2024",
    photo: "/images/team/ridho.jpg",
  },
  {
    name: "Ammar Arifin",
    nim: "09040624081",
    kelas: "H7A.7",
    angkatan: "2024",
    photo: "/images/team/ammar.jpg",
  },
  {
    name: "Che Mezofiona Azzahra",
    nim: "09040624083",
    kelas: "H7A.7",
    angkatan: "2024",
    photo: "/images/team/che.jpg",
  },
  {
    name: "Afifah Nur Farida",
    nim: "09020624020",
    kelas: "H7A.7",
    angkatan: "2024",
    photo: "/images/team/afifah.jpg",
  },
  {
    name: "Hilwa Ainindhiska Aisyah",
    nim: "09020624034",
    kelas: "H7A.7",
    angkatan: "2024",
    photo: "/images/team/hilwa.jpg",
  },
];

const LECTURER_PROFILE = {
  name: "Muhammad Andik Izzuddin, M.T.",
  nip: "198403072014031001",
  nidn: "2007038402",
  role: "Dosen Pengampu",
  affiliation: "Prodi Sistem Informasi, FST UINSA",
  photo: "/images/team/andik.jpg",
  portalUrl: "https://uinsa.ac.id/dosen/muhammad-andik-izzuddin",
  scholarUrl: "https://scholar.google.com/citations?user=QDi8wCgAAAAJ&hl=en",
};

function CircuitCornerSvg({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 180 120"
      aria-hidden="true"
      className={`pointer-events-none absolute top-0 h-28 w-44 opacity-25 ${
        flip ? "right-0 -scale-x-100" : "left-0"
      }`}
    >
      <path
        d="M0 20 H56 L78 42 H130 M0 48 H38 L62 72 H108 M0 78 H28 L46 96 H82"
        fill="none"
        stroke="#BAE6FD"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="132" cy="42" r="4.5" fill="#7DD3FC" />
      <circle cx="110" cy="72" r="4.5" fill="#7DD3FC" />
      <circle cx="84" cy="96" r="4.5" fill="#7DD3FC" />
    </svg>
  );
}

export default function LandingPage() {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("#beranda");
  const [heroLamps, setHeroLamps] = useState<LampStateMap>({
    ruang_tamu: true,
    kamar: true,
    dapur: false,
  });

  useEffect(() => {
    const ids = NAV_LINKS.map((l) => l.href.slice(1));
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(`#${visible[0].target.id}`);
        }
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleToggleHeroRoom = (room: LampKey) => {
    setHeroLamps((prev) => ({ ...prev, [room]: !prev[room] }));
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-page-grad text-[#0B1F4B]">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#D8E4F5] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <Link href="/" aria-label="SABDA Beranda" className="min-w-0 shrink">
            <SabdaLogo
              size="sm"
              showTagline
              tagline="Smart AI-Based Device Assistant"
            />
          </Link>

          <nav
            aria-label="Navigasi landing page"
            className="hidden items-center gap-1.5 md:flex"
          >
            {NAV_LINKS.map((link) => {
              const active = activeSection === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setActiveSection(link.href)}
                  className={`rounded-xl px-3 py-1.5 text-sm font-semibold transition-colors ${
                    active
                      ? "border border-[#BFD7F8] bg-[#E8F2FF] text-[#1046A8] shadow-2xs"
                      : "border border-transparent text-[#4B587A] hover:bg-[#F4F8FF] hover:text-[#1046A8]"
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            {user ? (
              <Link
                href="/dashboard"
                className="btn-grad inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-bold sm:px-4"
              >
                <Zap className="size-3.5 shrink-0" />
                <span>Dashboard</span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="btn-grad inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-bold sm:px-4"
              >
                <LogIn className="size-3.5 shrink-0" />
                <span>Masuk Akun</span>
              </Link>
            )}

            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-9 rounded-full border-[#CFE0F8] md:hidden"
                    aria-label="Buka menu navigasi"
                  />
                }
              >
                <Menu className="size-4 text-[#0B1F4B]" />
              </SheetTrigger>
              <SheetContent side="right" className="gap-0 bg-white p-0">
                <SheetHeader className="border-b border-[#E4E9F2] px-4 py-3.5 text-left">
                  <SheetTitle>
                    <SabdaLogo size="sm" />
                  </SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-1 p-3">
                  {NAV_LINKS.map((link) => {
                    const active = activeSection === link.href;
                    return (
                      <a
                        key={link.href}
                        href={link.href}
                        onClick={() => {
                          setActiveSection(link.href);
                          setMobileMenuOpen(false);
                        }}
                        className={`rounded-xl px-3 py-2 text-[13px] font-semibold transition-colors ${
                          active
                            ? "border border-[#BFD7F8] bg-[#E8F2FF] font-bold text-[#1046A8]"
                            : "text-[#0B1F4B] hover:bg-[#EEF5FF]"
                        }`}
                      >
                        {link.label}
                      </a>
                    );
                  })}
                  <div className="mt-3 flex flex-col gap-2 border-t border-[#E4E9F2] pt-3">
                    <Link
                      href={user ? "/dashboard" : "/login"}
                      onClick={() => setMobileMenuOpen(false)}
                      className="btn-grad inline-flex h-9 items-center justify-center rounded-xl text-xs font-bold"
                    >
                      {user ? "Buka Dashboard" : "Masuk Akun"}
                    </Link>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-14 px-4 pt-6 pb-16 sm:px-6 lg:px-8">
        {/* HERO BANNER (Cloud-Computing Structure + SABDA Poster Cobalt/Sky Palette) */}
        <section id="beranda" className="relative">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B2363] via-[#1545AB] to-[#2675EC] px-4 pt-7 pb-16 text-white shadow-xl shadow-blue-950/15 sm:px-10 sm:pt-12 sm:pb-24">
            <VantaHeroBg />
            <CircuitCornerSvg />
            <CircuitCornerSvg flip />

            <div className="relative z-10 grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
              {/* Left Copy */}
              <div className="space-y-5 lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/12 px-3.5 py-1 text-xs font-bold text-sky-100">
                  <SabdaVoiceLottie width={22} height={14} />
                  <span>AI dan Internet of Things</span>
                </div>

                <div className="space-y-1.5">
                  <h1 className="font-heading text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                    SABDA
                  </h1>
                  <p className="font-heading text-lg font-extrabold tracking-tight text-sky-300 sm:text-xl">
                    <RoughHighlight type="underline" color="#7DD3FC" strokeWidth={2.2} padding={2}>
                      Smart AI-Based Device Assistant
                    </RoughHighlight>
                  </p>
                  <p className="font-heading text-base font-semibold leading-snug text-blue-100 sm:text-lg">
                    Asisten Rumah Pintar Berbasis AI dan IoT
                  </p>
                </div>

                <p className="max-w-xl text-sm leading-relaxed text-blue-100 sm:text-base">
                  Prototipe sistem kendali rumah pintar yang menggabungkan{" "}
                  <strong className="text-white">Xiaozhi AI (ESP32-S3)</strong>{" "}
                  dengan <strong className="text-white">IoT Node (ESP32 V1)</strong>{" "}
                  untuk mengendalikan 3 lampu LED ruangan serta memantau suhu dan
                  kelembapan DHT22 secara Live demi hunian yang lebih cerdas dan
                  efisien.
                </p>

                <div className="grid grid-cols-2 gap-2.5 pt-1 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
                  <Link
                    href={user ? "/dashboard" : "/login"}
                    className="inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-white px-2.5 text-[11px] font-extrabold text-[#0B2363] shadow-lg shadow-blue-950/20 transition-colors hover:bg-sky-50 sm:px-5 sm:text-sm"
                  >
                    <LogIn className="size-3.5 shrink-0 text-[#1545AB] sm:size-4" />
                    <span>
                      {user ? "Buka Dashboard" : "Masuk Dashboard"}
                    </span>
                  </Link>
                  <a
                    href="#cara-kerja"
                    className="inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-white/25 bg-white/10 px-2.5 text-[11px] font-bold text-white transition-colors hover:bg-white/20 sm:px-5 sm:text-sm"
                  >
                    Pelajari Alur
                  </a>
                </div>
              </div>

              {/* Right Interactive Preview Card (Zero Overlap) */}
              <div className="lg:col-span-6">
                <div className="rounded-3xl border border-white/20 bg-white/95 p-4 text-[#0B1F4B] shadow-2xl shadow-blue-950/25 sm:p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <img
                        src="/images/sabda-device.jpg"
                        alt="Unit Suara SABDA ESP32-S3"
                        className="size-10 rounded-xl border border-[#DCE8F8] bg-[#F4F8FF] object-cover"
                      />
                      <div>
                        <p className="font-heading text-xs font-extrabold text-[#0B1F4B]">
                          Hai, saya SABDA
                        </p>
                        <p className="text-[11px] text-[#4B587A]">
                          Klik ruangan untuk pratinjau 3 LED rumah pintar
                        </p>
                      </div>
                    </div>
                    <div className="flex w-full items-center justify-center gap-2 rounded-full bg-[#EEF5FF] px-3 py-1.5 text-[11px] font-bold text-[#1046A8] sm:w-auto sm:py-1">
                      <SabdaVoiceLottie width={20} height={13} />
                      <span className="whitespace-nowrap">27.4 °C | 52 %RH</span>
                    </div>
                  </div>

                  <HouseIllustration
                    lamps={heroLamps}
                    onRoomClick={handleToggleHeroRoom}
                    interactive
                    showLabels={false}
                    className="rounded-2xl"
                  />

                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {(
                      [
                        { key: "ruang_tamu" as LampKey, label: "Ruang Tamu" },
                        { key: "kamar" as LampKey, label: "Kamar" },
                        { key: "dapur" as LampKey, label: "Dapur" },
                      ]
                    ).map((room) => {
                      const on = heroLamps[room.key];
                      return (
                        <button
                          key={room.key}
                          type="button"
                          onClick={() => handleToggleHeroRoom(room.key)}
                          className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-center text-[11px] font-bold transition-colors sm:flex-row sm:justify-between sm:px-3 sm:text-left sm:text-xs ${
                            on
                              ? "border-[#F59E0B]/40 bg-[#FFFBEB] text-[#0B1F4B]"
                              : "border-[#DCE6F7] bg-[#F7FAFF] text-[#64708A]"
                          }`}
                        >
                          <span className="whitespace-nowrap">{room.label}</span>
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                              on
                                ? "bg-[#FEF3C7] text-[#B45309]"
                                : "bg-[#E2E8F0] text-[#475569]"
                            }`}
                          >
                            {on ? "ON" : "OFF"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Floating 4-Pillar Trust Bar (2x2 compact grid on mobile, 4-col on desktop) */}
          <div className="relative z-20 mx-auto -mt-8 max-w-6xl px-1 sm:-mt-10 sm:px-4">
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#CFE0F8] bg-white p-3.5 shadow-lg shadow-blue-950/8 sm:p-4 lg:grid-cols-4">
              {HERO_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="flex flex-col items-center gap-2 rounded-xl bg-[#F8FBFF] p-3 text-center sm:flex-row sm:items-center sm:gap-3 sm:bg-transparent sm:p-0 sm:text-left"
                  >
                    <div
                      className={`flex size-9 shrink-0 items-center justify-center rounded-xl sm:size-10 ${pillar.tint}`}
                    >
                      <Icon className="size-4 sm:size-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold leading-snug text-[#0B1F4B]">
                        {pillar.title}
                      </p>
                      <p className="mt-0.5 text-[10px] leading-snug text-[#64708A] sm:text-[11px]">
                        {pillar.sub}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4-STAT STRIP */}
        <section aria-label="Ringkasan sistem SABDA">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {STATS.map((stat) => (
              <div
                key={stat.label}
                className="sabda-card p-5 text-center sm:text-left"
              >
                <p className="font-heading text-2xl font-extrabold text-[#1046A8] sm:text-3xl">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs font-bold text-[#0B1F4B]">
                  {stat.label}
                </p>
                <p className="mt-0.5 text-[11px] text-[#64708A]">{stat.sub}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FITUR UTAMA */}
        <section id="fitur" className="scroll-mt-20 space-y-6">
          <Reveal>
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
              <div className="space-y-2">
                <span className="poster-pill">Fitur Utama</span>
                <h2 className="font-heading text-2xl font-extrabold text-[#0B1F4B] sm:text-3xl">
                  Kendali Cerdas dalam{" "}
                  <RoughHighlight type="underline" color="#2675EC" strokeWidth={2.5} padding={2}>
                    Satu Ekosistem
                  </RoughHighlight>
                </h2>
              </div>
              <p className="max-w-md text-sm text-[#4B587A]">
                Seluruh fitur pada poster pameran SABDA terimplementasi nyata
                antara suara AI, perangkat keras ESP32, dan web dashboard.
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className={`rounded-2xl border bg-gradient-to-b p-3.5 shadow-xs transition-transform duration-200 hover:-translate-y-1 sm:p-5 ${feat.bg}`}
                >
                  <div
                    className={`mb-3 flex size-9 items-center justify-center rounded-xl sm:mb-4 sm:size-11 ${feat.iconBg}`}
                  >
                    <Icon className="size-4 sm:size-5" />
                  </div>
                  <h3 className="font-heading text-xs font-bold leading-snug text-[#0B1F4B] sm:text-base">
                    {feat.title}
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#4B587A] sm:mt-1.5 sm:text-xs">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* CARA KERJA (Aligned with Poster 4-Step Flow) */}
        <section id="cara-kerja" className="scroll-mt-20 space-y-6">
          <Reveal>
            <div className="space-y-2 text-center">
              <span className="poster-pill">Cara Kerja</span>
              <h2 className="font-heading text-2xl font-extrabold text-[#0B1F4B] sm:text-3xl">
                Alur Kerja Sistem SABDA
              </h2>
              <p className="mx-auto max-w-2xl text-sm text-[#4B587A]">
                Dari perintah suara pengguna hingga lampu LED menyala dan tampil
                pada dashboard pemantauan secara sinkron.
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="sabda-card relative p-3.5 sm:p-5">
                  <div className="mb-2.5 flex items-center justify-between sm:mb-3">
                    <div className="flex size-8 items-center justify-center rounded-xl bg-[#E8F2FF] text-[#1046A8] sm:size-10">
                      <Icon className="size-4 sm:size-5" />
                    </div>
                    <span className="flex size-6 items-center justify-center rounded-full bg-[#1545AB] font-heading text-[11px] font-extrabold text-white sm:size-7 sm:text-xs">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="font-heading text-xs font-bold leading-snug text-[#0B1F4B] sm:text-sm">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#64708A] sm:mt-1.5 sm:text-xs">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* PERANGKAT & MINIATUR */}
        <section id="perangkat" className="scroll-mt-20">
          <div className="sabda-panel overflow-hidden p-5 sm:p-8">
            <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
              <div className="space-y-4 lg:col-span-6">
                <span className="poster-pill">Hasil Produk</span>
                <h2 className="font-heading text-2xl font-extrabold text-[#0B1F4B] sm:text-3xl">
                  Miniatur Rumah Pintar 3 Ruangan
                </h2>
                <p className="text-sm leading-relaxed text-[#4B587A]">
                  Implementasi fisik SABDA berupa miniatur rumah berisi 3
                  ruangan (Ruang Tamu, Kamar, dan Dapur) dengan 3 lampu LED
                  berbasis GPIO serta 1 sensor suhu dan kelembapan DHT22.
                </p>

                <ul className="space-y-2.5 text-xs text-[#0B1F4B] sm:space-y-3 sm:text-sm">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#16A34A]" />
                    <span>
                      <strong>ESP32-S3 SABDA:</strong> Main Voice Assistant
                      dengan firmware Xiaozhi bawaan, mikrofon INMP441,
                      amplifier MAX98357A, speaker, dan layar OLED.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#16A34A]" />
                    <span>
                      <strong>ESP32 V1 IoT Node:</strong> Mengendalikan 3 lampu
                      LED melalui GPIO (23, 4, 19) dan membaca sensor DHT22
                      (GPIO 27) sebagai sumber data Live dashboard.
                    </span>
                  </li>
                </ul>

                <div className="grid grid-cols-2 gap-2.5 pt-2 sm:flex sm:flex-wrap sm:gap-3">
                  <Link
                    href="/dashboard/devices"
                    className="btn-grad inline-flex h-10 items-center justify-center rounded-xl px-3 text-xs font-bold sm:px-5"
                  >
                    Status Perangkat
                  </Link>
                  <Link
                    href="/dashboard/control"
                    className="inline-flex h-10 items-center justify-center rounded-xl border border-[#CFE0F8] bg-[#EEF5FF] px-3 text-xs font-bold text-[#1046A8] hover:bg-[#DFECFF] sm:px-5"
                  >
                    Uji Kontrol Lampu
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 lg:col-span-6">
                <div className="overflow-hidden rounded-2xl border border-[#DCE8F8] bg-[#F6FAFF] p-2.5 sm:p-3">
                  <img
                    src="/images/sabda-device.jpg"
                    alt="Unit Suara SABDA ESP32-S3"
                    className="h-32 w-full rounded-xl bg-white object-contain p-1.5 sm:h-44"
                  />
                  <p className="mt-2 font-heading text-xs font-bold text-[#0B1F4B]">
                    Unit Suara SABDA (ESP32-S3)
                  </p>
                  <p className="text-[10px] text-[#64708A] sm:text-[11px]">
                    Mikrofon, speaker, OLED, Xiaozhi AI
                  </p>
                </div>
                <div className="overflow-hidden rounded-2xl border border-[#DCE8F8] bg-[#F6FAFF] p-2.5 sm:p-3">
                  <img
                    src="/images/device-esp32-v1.jpg"
                    alt="Node IoT ESP32 V1 dan DHT22"
                    className="h-32 w-full rounded-xl object-cover sm:h-44"
                  />
                  <p className="mt-2 font-heading text-xs font-bold text-[#0B1F4B]">
                    Node IoT (ESP32 V1 + DHT22)
                  </p>
                  <p className="text-[10px] text-[#64708A] sm:text-[11px]">
                    3 Lampu LED GPIO dan Sensor DHT22
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PENGUJIAN SISTEM (Aligned with Poster Pengujian Block) */}
        <section id="pengujian" className="scroll-mt-20 space-y-6">
          <Reveal>
            <div className="space-y-2 text-center">
              <span className="poster-pill">Pengujian</span>
              <h2 className="font-heading text-2xl font-extrabold text-[#0B1F4B] sm:text-3xl">
                Parameter Evaluasi Sistem SABDA
              </h2>
            </div>
          </Reveal>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {TEST_METRICS.map((metric) => {
              const Icon = metric.icon;
              return (
                <div key={metric.title} className="sabda-card p-3.5 sm:p-5">
                  <div className="mb-2.5 flex size-8 items-center justify-center rounded-xl bg-[#E8F2FF] text-[#1046A8] sm:mb-3 sm:size-10">
                    <Icon className="size-4 sm:size-5" />
                  </div>
                  <h3 className="font-heading text-xs font-bold leading-snug text-[#0B1F4B] sm:text-sm">
                    {metric.title}
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#64708A] sm:mt-1.5 sm:text-xs">
                    {metric.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* GALERI PRODUK */}
        <section id="galeri" className="scroll-mt-20 space-y-6">
          <Reveal>
            <div className="space-y-2 text-center">
              <span className="poster-pill">Galeri Produk</span>
              <h2 className="font-heading text-2xl font-extrabold text-[#0B1F4B] sm:text-3xl">
                Visualisasi Perangkat dan Dashboard
              </h2>
            </div>
          </Reveal>
          <GallerySlider />
        </section>

        {/* DOSEN PENGAMPU DAN TIM PENGEMBANG */}
        <section id="tim" className="scroll-mt-20 space-y-12">
          {/* Blok 1: Dosen Pengampu */}
          <div className="space-y-6">
            <Reveal>
              <div className="space-y-2 text-center">
                <span className="poster-pill">Dosen Pengampu</span>
                <h2 className="font-heading text-2xl font-extrabold text-[#0B1F4B] sm:text-3xl">
                  Dosen Pengampu Mata Kuliah
                </h2>
                <p className="mx-auto max-w-xl text-xs text-[#4B587A] sm:text-sm">
                  Pembimbing Proyek Ujian Akhir Semester Mata Kuliah Internet of
                  Things, Program Studi Sistem Informasi, FST UIN Sunan Ampel
                  Surabaya.
                </p>
              </div>
            </Reveal>

            <div className="mx-auto max-w-3xl">
              <article className="sabda-card overflow-hidden border-[#CFE0F8] p-5 sm:p-6">
                <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-7">
                  <div className="size-40 shrink-0 overflow-hidden rounded-2xl border border-[#E4EBF7] bg-white sm:size-44">
                    <img
                      src={LECTURER_PROFILE.photo}
                      alt={LECTURER_PROFILE.name}
                      className="h-full w-full object-contain object-bottom"
                    />
                  </div>
                  <div className="flex flex-1 flex-col items-center text-center sm:items-start sm:text-left">
                    <span className="inline-flex rounded-full bg-[#1046A8] px-3 py-1 text-[11px] font-bold text-white">
                      {LECTURER_PROFILE.role}
                    </span>
                    <h3 className="mt-2.5 font-heading text-lg font-extrabold text-[#0B1F4B] sm:text-xl">
                      {LECTURER_PROFILE.name}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-[#1545AB]">
                      NIP {LECTURER_PROFILE.nip} | NIDN {LECTURER_PROFILE.nidn}
                    </p>
                    <div className="mt-2 space-y-0.5 text-xs text-[#4B587A]">
                      <p className="font-medium text-[#0B1F4B]">
                        Program Studi Sistem Informasi
                      </p>
                      <p>Fakultas Sains dan Teknologi</p>
                      <p className="text-[#64708A]">UIN Sunan Ampel Surabaya</p>
                    </div>
                    <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                      <a
                        href={LECTURER_PROFILE.portalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full border border-[#CFE0F8] bg-[#F5F9FF] px-3.5 py-1 text-xs font-semibold text-[#1046A8] transition-colors hover:bg-[#E8F2FF]"
                      >
                        Portal Dosen UINSA
                      </a>
                      <a
                        href={LECTURER_PROFILE.scholarUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full border border-[#CFE0F8] bg-[#F5F9FF] px-3.5 py-1 text-xs font-semibold text-[#1046A8] transition-colors hover:bg-[#E8F2FF]"
                      >
                        Google Scholar
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>

          {/* Blok 2: Tim Pengembang Kelompok 3 */}
          <div className="space-y-6">
            <Reveal>
              <div className="space-y-2 text-center">
                <span className="poster-pill">Tim Pengembang</span>
                <h2 className="font-heading text-2xl font-extrabold text-[#0B1F4B] sm:text-3xl">
                  Anggota Kelompok 3
                </h2>
                <p className="mx-auto max-w-xl text-xs text-[#4B587A] sm:text-sm">
                  Kelas H7A.7, Angkatan 2024, Program Studi Sistem Informasi,
                  Fakultas Sains dan Teknologi, UIN Sunan Ampel Surabaya.
                </p>
              </div>
            </Reveal>

            <div className="flex flex-wrap justify-center gap-3.5 sm:gap-4 lg:grid lg:grid-cols-5">
              {TEAM_MEMBERS.map((member) => (
                <article
                  key={member.nim}
                  className="sabda-card-interactive flex w-[calc(50%-0.45rem)] flex-col overflow-hidden sm:w-[calc(33.333%-0.75rem)] lg:w-full"
                >
                  <div className="aspect-square w-full overflow-hidden border-b border-[#E4EBF7] bg-white p-2 pb-0">
                    <img
                      src={member.photo}
                      alt={member.name}
                      className="h-full w-full object-contain object-bottom"
                    />
                  </div>
                  <div className="flex flex-1 flex-col items-center p-3.5 text-center sm:p-4">
                    <span className="rounded-full border border-[#CFE0F8] bg-[#EEF5FF] px-2.5 py-0.5 text-[10px] font-bold text-[#1046A8]">
                      Kelompok 3
                    </span>
                    <h3 className="mt-2 font-heading text-xs font-bold leading-snug text-[#0B1F4B] sm:text-[13px]">
                      {member.name}
                    </h3>
                    <p className="mt-1 text-[11px] font-semibold text-[#1545AB]">
                      NIM {member.nim}
                    </p>
                    <div className="mt-1.5 space-y-0.5 text-[10px] leading-snug text-[#4B587A] sm:text-[11px]">
                      <p className="font-medium text-[#0B1F4B]">
                        Kelas {member.kelas} | Angkatan {member.angkatan}
                      </p>
                      <p>Program Studi Sistem Informasi</p>
                      <p className="text-[#64708A]">Fakultas Sains dan Teknologi</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Structured Navy Footer (Cloud-Computing Signature Pattern + Kelompok 3 Identity) */}
      <footer className="border-t border-white/10 bg-[#0A1A42] text-slate-300">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-white">
              <img
                src="/images/sabda-logo.jpg"
                alt="Logo SABDA"
                className="size-9 rounded-xl object-cover"
              />
              <div>
                <p className="font-heading text-base font-extrabold leading-none text-white">
                  SABDA
                </p>
                <p className="mt-0.5 text-[11px] text-sky-200">
                  Smart AI-Based Device Assistant
                </p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              Prototipe sistem kendali rumah pintar berbasis interaksi suara AI
              (Xiaozhi) dan Internet of Things (ESP32) yang terintegrasi dengan
              dashboard web dan PostgreSQL.
            </p>
          </div>

          <div>
            <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-white">
              Navigasi
            </p>
            <div className="flex flex-col gap-2 text-xs">
              <a href="#beranda" className="text-slate-300 hover:text-white">
                Beranda
              </a>
              <a href="#fitur" className="text-slate-300 hover:text-white">
                Fitur Utama
              </a>
              <a href="#cara-kerja" className="text-slate-300 hover:text-white">
                Cara Kerja
              </a>
              <a href="#tim" className="text-slate-300 hover:text-white">
                Tim Pengembang
              </a>
              <Link href="/dashboard" className="text-slate-300 hover:text-white">
                Dashboard Live
              </Link>
              <Link href="/login" className="text-slate-300 hover:text-white">
                Masuk Akun Keluarga
              </Link>
            </div>
          </div>

          <div>
            <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-white">
              Perangkat Keras
            </p>
            <div className="flex flex-col gap-2 text-xs text-slate-300">
              <span>ESP32-S3 (Xiaozhi Voice AI)</span>
              <span>ESP32 V1 (IoT Node + MCP)</span>
              <span>Sensor Suhu dan Kelembapan DHT22</span>
              <span>3 Lampu LED GPIO (23, 4, 19)</span>
              <span>Backend Microservices + PostgreSQL</span>
            </div>
          </div>

          <div>
            <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-white">
              Kelompok 3 (UINSA)
            </p>
            <ul className="space-y-1.5 text-xs text-slate-300">
              {TEAM_MEMBERS.map((member) => (
                <li key={member.nim}>
                  {member.name}{" "}
                  <span className="text-slate-400">({member.nim})</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] text-sky-200">
              Prodi Sistem Informasi, FST UIN Sunan Ampel Surabaya
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
