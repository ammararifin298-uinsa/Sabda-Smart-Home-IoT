"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Activity,
  Bot,
  Eye,
  EyeOff,
  Home,
  Lightbulb,
  Lock,
  Mail,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { SabdaLogo } from "@/components/branding/sabda-logo";
import { StatusBadge } from "@/components/ui/status-badge";
import { WaveDecor } from "@/components/ui/motion-kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";

const QUICK_ACCOUNTS = [
  {
    label: "Suami (Admin)",
    sub: "Hendra Wijaya",
    email: "ayah@sabda.id",
    password: "ayah123",
  },
  {
    label: "Istri",
    sub: "Nadia Kusuma",
    email: "ibu@sabda.id",
    password: "ibu123",
  },
];

const loginSchema = z.object({
  email: z.string().email("Masukkan format email yang valid."),
  password: z.string().min(4, "Kata sandi minimal 4 karakter."),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const TRUST_CARDS = [
  { icon: Zap, top: "Akses", bottom: "Cepat" },
  { icon: Lightbulb, top: "Kontrol", bottom: "3 Lampu LED" },
  { icon: Activity, top: "Sensor", bottom: "Live 5 Detik" },
  { icon: Bot, top: "Asisten", bottom: "AI Xiaozhi" },
];

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "ayah@sabda.id",
      password: "ayah123",
    },
  });

  const selectedEmail = watch("email");

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitting(true);
    const result = await login(values.email, values.password);
    setSubmitting(false);
    if (!result.ok || !result.user) {
      toast.error("Login gagal", {
        description: result.error || "Periksa kembali email dan kata sandi.",
      });
      return;
    }
    toast.success(`Selamat datang, ${result.user.name}`, {
      description: `Masuk sebagai ${result.user.relation} (${result.user.authMode === "postgres" ? "PostgreSQL Auth" : "Mode Demo"}).`,
    });
    router.replace("/dashboard");
    router.refresh();
  };

  return (
    <div className="bg-hero-grad relative flex min-h-dvh w-full flex-col justify-between overflow-hidden">
      {/* Subtle sweeping light-theme waves */}
      <WaveDecor className="absolute -bottom-8 -left-24 h-64 w-[820px] opacity-60" />
      <WaveDecor
        flip
        className="absolute -top-10 -right-24 h-64 w-[820px] opacity-40"
      />

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-4 sm:px-6 sm:py-8 lg:px-8">
        <div className="grid w-full grid-cols-1 items-center gap-4 lg:grid-cols-12 lg:gap-10">
          {/* Left Light-Theme Showcase Column (compact header on mobile so Login fits without scroll) */}
          <div className="flex flex-col space-y-4 lg:col-span-7 lg:space-y-6">
            <div className="flex items-center justify-between gap-3">
              <Link href="/" aria-label="Beranda SABDA">
                <SabdaLogo
                  size="sm"
                  showTagline
                  tagline="Smart AI-Based Device Assistant"
                />
              </Link>
              <Link
                href="/"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#DCE6F7] bg-white px-3.5 text-xs font-semibold text-[#0B1F4B] shadow-xs transition-colors hover:border-[#1545AB] hover:text-[#1545AB]"
              >
                <Home className="size-3.5 text-[#1545AB]" />
                Beranda
              </Link>
            </div>

            <div className="hidden space-y-2.5 lg:block">
              <div className="h-1 w-10 rounded-full bg-[#1545AB]" />
              <h1 className="font-heading text-3xl font-extrabold leading-[1.12] tracking-tight text-[#0B1F4B] sm:text-4xl xl:text-[42px]">
                Selamat Datang di <span className="text-grad">SABDA</span>
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-[#4B587A] sm:text-base">
                Kelola rumah pintar berbasis AI Voice Assistant (ESP32-S3
                Xiaozhi) dan IoT Node (ESP32 V1) dengan pemantauan sensor DHT22
                serta kontrol 3 lampu LED secara Live.
              </p>
            </div>

            {/* 4 Pillar Cards (Desktop only so Mobile Login fits 1 screen without scroll) */}
            <div className="hidden grid-cols-2 gap-3 sm:grid-cols-4 lg:grid">
              {TRUST_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={`${card.top}-${card.bottom}`}
                    className="sabda-card-interactive flex flex-col items-start gap-2.5 p-4"
                  >
                    <div className="flex size-9 items-center justify-center rounded-xl bg-[#E8F2FF] text-[#1545AB]">
                      <Icon className="size-4" />
                    </div>
                    <div className="text-xs font-bold leading-snug text-[#0B1F4B]">
                      <div>{card.top}</div>
                      <div className="font-medium text-[#64708A]">
                        {card.bottom}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Device & Auth Banner (Desktop only) */}
            <div className="sabda-card hidden items-center gap-4 p-4 lg:flex">
              <img
                src="/images/sabda-device.jpg"
                alt="Perangkat SABDA ESP32-S3"
                className="size-14 shrink-0 rounded-2xl border border-[#DCE6F7] bg-[#F7FAFF] object-cover"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-heading text-sm font-bold text-[#0B1F4B]">
                    Akses Keluarga dan Admin Rumah
                  </p>
                  <StatusBadge variant="live" className="text-[10px]">
                    PostgreSQL Auth
                  </StatusBadge>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#64708A]">
                  Suami sebagai Admin Rumah (akses penuh) dan Istri sebagai
                  Anggota Keluarga dengan pencatatan riwayat aktivitas otomatis.
                </p>
              </div>
            </div>
          </div>

          {/* Right Clean Login Card (5 cols, full column width, balanced) */}
          <div className="w-full lg:col-span-5">
            <div className="sabda-panel p-5 sm:p-8">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-heading text-xl font-extrabold text-[#0B1F4B]">
                    Masuk ke SABDA
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64708A]">
                    Gunakan akun keluarga untuk mengakses dashboard
                  </p>
                </div>
                <StatusBadge variant="live">
                  <ShieldCheck className="size-3" />
                  RBAC
                </StatusBadge>
              </div>

              <div className="mt-5 space-y-2 rounded-2xl border border-[#DCE6F7] bg-[#F7FAFF] p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0B1F4B]">
                  <Users className="size-3.5 text-[#1545AB]" />
                  <span>Pilih cepat akun pameran:</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {QUICK_ACCOUNTS.map((acc) => {
                    const active = selectedEmail === acc.email;
                    return (
                      <button
                        key={acc.email}
                        type="button"
                        onClick={() => {
                          setValue("email", acc.email, {
                            shouldValidate: true,
                          });
                          setValue("password", acc.password, {
                            shouldValidate: true,
                          });
                        }}
                        className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                          active
                            ? "border-[#1545AB] bg-[#EEF5FF] ring-1 ring-[#1545AB]/20"
                            : "border-[#DCE6F7] bg-white hover:border-[#1545AB]/50 hover:bg-[#F4F8FF]"
                        }`}
                      >
                        <p className="text-xs font-bold text-[#0B1F4B]">
                          {acc.label}
                        </p>
                        <p className="truncate text-[11px] text-[#64708A]">
                          {acc.sub}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="email"
                    className="text-xs font-semibold text-[#0B1F4B]"
                  >
                    Email Akun
                  </Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#64708A]" />
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      className="h-11 rounded-xl border-[#DCE6F7] bg-[#F9FBFF] pl-9 text-sm text-[#0B1F4B] focus:bg-white"
                      {...register("email")}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-xs text-[#DC2626]">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="password"
                    className="text-xs font-semibold text-[#0B1F4B]"
                  >
                    Kata Sandi
                  </Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#64708A]" />
                    <Input
                      id="password"
                      type={showPass ? "text" : "password"}
                      autoComplete="current-password"
                      className="h-11 rounded-xl border-[#DCE6F7] bg-[#F9FBFF] pl-9 pr-10 text-sm text-[#0B1F4B] focus:bg-white"
                      {...register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      aria-label={
                        showPass
                          ? "Sembunyikan kata sandi"
                          : "Tampilkan kata sandi"
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64708A] hover:text-[#0B1F4B]"
                    >
                      {showPass ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-xs text-[#DC2626]">
                      {errors.password.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-0.5 text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-[#64708A]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="size-4 rounded border-[#CBD7EC] accent-[#1545AB]"
                    />
                    <span>Ingat email saya</span>
                  </label>
                  <span className="font-medium text-[#1545AB]">
                    Cookie JWT Aman
                  </span>
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  className="btn-grad mt-2 h-11 w-full rounded-xl text-sm font-bold"
                >
                  {submitting ? "Memverifikasi Akun..." : "Masuk ke Dashboard"}
                </Button>
              </form>
            </div>

            {/* Compact SABDA Highlights (Mobile only, below login so form stays 1-screen without scroll) */}
            <div className="mt-3 space-y-2.5 lg:hidden">
              <div className="grid grid-cols-3 gap-2">
                {TRUST_CARDS.slice(1).map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={`${card.top}-${card.bottom}`}
                      className="flex flex-col items-center rounded-2xl border border-[#DCE6F7] bg-white/90 px-2 py-2.5 text-center shadow-2xs"
                    >
                      <div className="flex size-7 items-center justify-center rounded-lg bg-[#E8F2FF] text-[#1545AB]">
                        <Icon className="size-3.5" />
                      </div>
                      <p className="mt-1.5 text-[11px] font-bold leading-tight text-[#0B1F4B]">
                        {card.bottom}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-[#DCE6F7] bg-white/90 px-3.5 py-2.5 shadow-2xs">
                <img
                  src="/images/sabda-device.jpg"
                  alt="Perangkat SABDA ESP32-S3"
                  className="size-10 shrink-0 rounded-xl border border-[#DCE6F7] bg-[#F7FAFF] object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-heading text-xs font-bold text-[#0B1F4B]">
                      Akses Keluarga dan Admin
                    </p>
                    <StatusBadge variant="live" className="shrink-0 text-[10px]">
                      PostgreSQL Auth
                    </StatusBadge>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-[#64708A]">
                    Suami (Admin Rumah) dan Istri dengan log aktivitas otomatis.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-5 text-center text-xs text-[#64708A]">
        SABDA Smart AI-Based Device Assistant, Kelompok 3 Prodi Sistem Informasi UINSA
      </footer>
    </div>
  );
}
