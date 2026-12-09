"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Bell,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Plus,
  Shield,
  Sliders,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useDeviceState } from "@/hooks/use-device-state";
import { useAuth } from "@/hooks/use-auth";
import type { DataSourceMode } from "@/types/sabda";
import { usePageLoading } from "@/hooks/use-page-loading";
import { DashboardPageSkeleton } from "@/components/ui/page-states";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataModeBadge } from "@/components/ui/data-mode-badge";
import { SabdaLogo } from "@/components/branding/sabda-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const profileSchema = z.object({
  profileName: z.string().min(2, "Nama minimal 2 karakter."),
  profileRole: z.string().min(2, "Peran minimal 2 karakter."),
  profileEmail: z.string().email("Email tidak valid."),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

interface ManagedUser {
  id: number;
  email: string;
  name: string;
  role: "admin" | "family";
  relation: string;
}

export default function SettingsPage() {
  const isLoading = usePageLoading(600);
  const { settings, updateSettings, dataSourceMode, setDataSourceMode } =
    useDeviceState();
  const { user, isAdmin } = useAuth();
  const [familyUsers, setFamilyUsers] = useState<ManagedUser[]>([]);
  const [usersSource, setUsersSource] = useState<"postgres" | "demo">("postgres");
  const [newName, setNewName] = useState("");
  const [newRelation, setNewRelation] = useState("Anak");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("sabda123");
  const [savingUser, setSavingUser] = useState(false);

  // State Ganti Kata Sandi (berfungsi di Mode Live PostgreSQL maupun Mode Demo)
  const [currentPass, setCurrentPass] = useState("");
  const [nextPass, setNextPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNextPass, setShowNextPass] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPass || !nextPass || !confirmPass) {
      toast.error("Semua kolom kata sandi wajib diisi.");
      return;
    }
    if (nextPass.length < 6) {
      toast.error("Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (nextPass !== confirmPass) {
      toast.error("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }
    setSavingPassword(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          currentPassword: currentPass,
          newPassword: nextPass,
          confirmPassword: confirmPass,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        mode?: "postgres" | "demo";
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        toast.error(data.error || "Gagal mengganti kata sandi.");
        return;
      }
      toast.success("Kata sandi berhasil diperbarui", {
        description:
          data.message ||
          (data.mode === "postgres"
            ? "Tersimpan langsung di database PostgreSQL."
            : "Tersimpan pada sesi Mode Demo aktif."),
      });
      setCurrentPass("");
      setNextPass("");
      setConfirmPass("");
    } catch {
      toast.error("Terjadi kesalahan saat memperbarui kata sandi.");
    } finally {
      setSavingPassword(false);
    }
  };

  const loadUsers = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/users", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          users: ManagedUser[];
          source: "postgres" | "demo";
        };
        setFamilyUsers(data.users ?? []);
        setUsersSource(data.source ?? "postgres");
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) {
      toast.error("Nama dan email wajib diisi.");
      return;
    }
    setSavingUser(true);
    try {
      const res = await fetch("/api/auth/users", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          relation: newRelation.trim() || "Anggota Keluarga",
          email: newEmail.trim().toLowerCase(),
          password: newPassword,
          role: "family",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Gagal menambahkan akun keluarga.");
      } else {
        toast.success(`Akun ${newName.trim()} ditambahkan ke PostgreSQL.`);
        setNewName("");
        setNewEmail("");
        await loadUsers();
      }
    } finally {
      setSavingUser(false);
    }
  };

  const handleDeleteUser = async (target: ManagedUser) => {
    const res = await fetch(`/api/auth/users?id=${target.id}`, {
      method: "DELETE",
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      toast.error(data.error || "Gagal menghapus akun.");
      return;
    }
    toast.success(`Akun ${target.name} dihapus.`);
    await loadUsers();
  };

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      profileName: user?.name ?? settings.profileName,
      profileRole: user?.relation ?? settings.profileRole,
      profileEmail: user?.email ?? settings.profileEmail,
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        profileName: user.name,
        profileRole: user.relation,
        profileEmail: user.email,
      });
    }
  }, [user, reset]);

  if (isLoading) {
    return <DashboardPageSkeleton cards={2} />;
  }

  const onSaveProfile = (values: ProfileFormValues) => {
    updateSettings(values);
    toast.success("Profil diperbarui", {
      description: `Informasi tampilan diperbarui untuk ${values.profileName}.`,
    });
  };

  return (
    <div className="stagger space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-xl font-bold text-[#0B1F4B]">
              Pengaturan Sistem SABDA
            </h2>
            <DataModeBadge />
          </div>
          <p className="mt-1 text-sm text-[#64708A]">
            Kelola profil akun aktif, akses keluarga RBAC, preferensi aplikasi,
            notifikasi, dan informasi sistem.
          </p>
        </div>
      </div>

      {/* 5 Settings Tabs (3 atas + 2 bawah rata tengah simetris di mobile) */}
      <Tabs defaultValue="profil" className="space-y-5">
        <TabsList className="grid !h-auto w-full grid-cols-6 gap-1.5 rounded-2xl border border-[#E4E9F2] bg-white p-1.5 sm:inline-flex sm:w-auto sm:flex-nowrap sm:justify-start sm:gap-1">
          <TabsTrigger value="profil" className="col-span-2 h-9 justify-center rounded-xl text-xs gap-1.5 px-2.5 data-active:bg-[#EEF4FF] data-active:text-[#1545AB] data-active:shadow-none sm:col-span-1 sm:px-3">
            <User className="size-3.5 shrink-0" />
            <span>Profil</span>
          </TabsTrigger>
          <TabsTrigger value="akun" className="col-span-2 h-9 justify-center rounded-xl text-xs gap-1.5 px-2.5 data-active:bg-[#EEF4FF] data-active:text-[#1545AB] data-active:shadow-none sm:col-span-1 sm:px-3">
            <Shield className="size-3.5 shrink-0" />
            <span>Akun</span>
          </TabsTrigger>
          <TabsTrigger value="preferensi" className="col-span-2 h-9 justify-center rounded-xl text-xs gap-1.5 px-2.5 data-active:bg-[#EEF4FF] data-active:text-[#1545AB] data-active:shadow-none sm:col-span-1 sm:px-3">
            <Sliders className="size-3.5 shrink-0" />
            <span>Preferensi</span>
          </TabsTrigger>
          <TabsTrigger value="notifikasi" className="col-span-2 col-start-2 h-9 justify-center rounded-xl text-xs gap-1.5 px-2.5 data-active:bg-[#EEF4FF] data-active:text-[#1545AB] data-active:shadow-none sm:col-span-1 sm:col-start-auto sm:px-3">
            <Bell className="size-3.5 shrink-0" />
            <span>Notifikasi</span>
          </TabsTrigger>
          <TabsTrigger value="tentang" className="col-span-2 col-start-4 h-9 justify-center rounded-xl text-xs gap-1.5 px-2.5 data-active:bg-[#EEF4FF] data-active:text-[#1545AB] data-active:shadow-none sm:col-span-1 sm:col-start-auto sm:px-3">
            <Info className="size-3.5 shrink-0" />
            <span>Tentang</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Profil (Full-width balanced 2-column grid) */}
        <TabsContent value="profil">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="sabda-card p-5 sm:p-6">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-heading text-base font-bold text-[#0B1F4B]">
                    Informasi Profil Akun
                  </h3>
                  <StatusBadge variant={isAdmin ? "live" : "success"}>
                    {isAdmin ? "Admin Rumah" : "Anggota Keluarga"}
                  </StatusBadge>
                </div>
                <p className="text-xs text-[#64708A]">
                  Data akun aktif yang terhubung langsung dengan autentikasi
                  PostgreSQL SABDA.
                </p>
              </div>
            <form onSubmit={handleSubmit(onSaveProfile)} className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="profileName" className="text-xs font-semibold">
                  Nama Lengkap
                </Label>
                <Input
                  id="profileName"
                  className="h-10 rounded-[10px]"
                  {...register("profileName")}
                />
                {errors.profileName && (
                  <p className="text-xs text-[#DC2626]">
                    {errors.profileName.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profileRole" className="text-xs font-semibold">
                  Peran
                </Label>
                <Input
                  id="profileRole"
                  className="h-10 rounded-[10px]"
                  {...register("profileRole")}
                />
                {errors.profileRole && (
                  <p className="text-xs text-[#DC2626]">
                    {errors.profileRole.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profileEmail" className="text-xs font-semibold">
                  Email
                </Label>
                <Input
                  id="profileEmail"
                  type="email"
                  className="h-10 rounded-[10px]"
                  {...register("profileEmail")}
                />
                {errors.profileEmail && (
                  <p className="text-xs text-[#DC2626]">
                    {errors.profileEmail.message}
                  </p>
                )}
              </div>

              <Button type="submit" className="h-10 w-full sm:w-auto rounded-xl px-6 btn-grad">
                Simpan Profil
              </Button>
            </form>
              </div>

              {/* Kartu Ganti Kata Sandi (Live PostgreSQL & Mode Demo) */}
              <div className="sabda-card p-5 sm:p-6">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="inline-flex items-center gap-2 font-heading text-base font-bold text-[#0B1F4B]">
                      <KeyRound className="size-4 text-[#1545AB]" />
                      Ganti Kata Sandi
                    </h3>
                    <StatusBadge variant={user?.authMode === "postgres" ? "live" : "simulasi"}>
                      {user?.authMode === "postgres" ? "PostgreSQL" : "Mode Demo"}
                    </StatusBadge>
                  </div>
                  <p className="text-xs text-[#64708A]">
                    Perbarui kata sandi akun aktif ({user?.email ?? settings.profileEmail}). Minimal 6 karakter.
                  </p>
                </div>

                <form onSubmit={handleChangePassword} className="mt-4 space-y-3.5">
                  <div className="space-y-1.5">
                    <Label htmlFor="currentPass" className="text-xs font-semibold">
                      Kata Sandi Saat Ini
                    </Label>
                    <div className="relative">
                      <Input
                        id="currentPass"
                        type={showCurrentPass ? "text" : "password"}
                        value={currentPass}
                        onChange={(e) => setCurrentPass(e.target.value)}
                        placeholder="Masukkan kata sandi saat ini"
                        autoComplete="current-password"
                        className="h-10 rounded-[10px] pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPass((v) => !v)}
                        aria-label={showCurrentPass ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64708A] hover:text-[#0B1F4B]"
                      >
                        {showCurrentPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="nextPass" className="text-xs font-semibold">
                        Kata Sandi Baru
                      </Label>
                      <div className="relative">
                        <Input
                          id="nextPass"
                          type={showNextPass ? "text" : "password"}
                          value={nextPass}
                          onChange={(e) => setNextPass(e.target.value)}
                          placeholder="Minimal 6 karakter"
                          autoComplete="new-password"
                          className="h-10 rounded-[10px] pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNextPass((v) => !v)}
                          aria-label={showNextPass ? "Sembunyikan kata sandi baru" : "Tampilkan kata sandi baru"}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64708A] hover:text-[#0B1F4B]"
                        >
                          {showNextPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="confirmPass" className="text-xs font-semibold">
                        Konfirmasi Kata Sandi Baru
                      </Label>
                      <Input
                        id="confirmPass"
                        type={showNextPass ? "text" : "password"}
                        value={confirmPass}
                        onChange={(e) => setConfirmPass(e.target.value)}
                        placeholder="Ulangi kata sandi baru"
                        autoComplete="new-password"
                        className="h-10 rounded-[10px]"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={savingPassword}
                    className="h-10 w-full sm:w-auto rounded-xl px-6 btn-grad"
                  >
                    {savingPassword ? "Menyimpan..." : "Perbarui Kata Sandi"}
                  </Button>
                </form>
              </div>
            </div>

            {/* Right column: Ringkasan Sesi & Hak Akses RBAC */}
            <div className="sabda-card flex flex-col justify-between p-6 lg:col-span-5">
              <div className="space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1046A8] to-[#2675EC] font-heading text-lg font-extrabold text-white">
                    {(user?.name ?? "S").slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-heading text-base font-bold text-[#0B1F4B]">
                      {user?.name ?? settings.profileName}
                    </p>
                    <p className="truncate text-xs text-[#64708A]">
                      {user?.relation ?? settings.profileRole}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-[#DCE6F7] bg-[#F7FAFF] p-4 text-xs">
                  <p className="font-semibold text-[#0B1F4B]">
                    Hak Akses Peran ({isAdmin ? "Admin Rumah" : "Keluarga"})
                  </p>
                  <ul className="space-y-1.5 text-[#4B587A]">
                    <li>• Pantau sensor DHT22 dan grafik Live</li>
                    <li>• Kontrol 3 lampu LED (Ruang Tamu, Kamar, Dapur)</li>
                    <li>• Lihat riwayat perintah suara dan aktivitas</li>
                    {isAdmin ? (
                      <>
                        <li className="font-semibold text-[#1046A8]">
                          • Kelola akun keluarga dan pengaturan teknis (Admin)
                        </li>
                        <li className="font-semibold text-[#1046A8]">
                          • Ubah mode sumber data Live dan Demo (Admin)
                        </li>
                      </>
                    ) : (
                      <li className="text-[#64708A]">
                        • Pengaturan teknis dan manajemen akun dikunci khusus Admin
                      </li>
                    )}
                  </ul>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E4E9F2] pt-3 text-xs text-[#64708A]">
                <span>Metode Autentikasi</span>
                <StatusBadge variant="live">
                  {user?.authMode === "postgres" ? "PostgreSQL + JWT" : "Sesi Aktif"}
                </StatusBadge>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Tab 2: Akun (Full-width 2-column grid) */}
        <TabsContent value="akun">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <div className="sabda-card p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-heading text-base font-bold text-[#0B1F4B]">
                    Keamanan dan Sesi Akun
                  </h3>
                  <StatusBadge variant={user?.authMode === "postgres" ? "live" : "neutral"}>
                    {user
                      ? user.authMode === "postgres"
                        ? "PostgreSQL Auth"
                        : "Fallback Auth"
                      : "Belum Masuk"}
                  </StatusBadge>
                </div>

                <div className="rounded-xl border border-[#E4E9F2] bg-[#F7F9FC] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#0B1F4B]">
                      {user ? `${user.name} (${user.relation})` : "Memuat sesi..."}
                    </p>
                    <p className="text-xs text-[#64708A]">
                      {user
                        ? `${user.email} | Hak akses: ${user.role === "admin" ? "Admin Rumah (Penuh)" : "Anggota Keluarga"}`
                        : "Memverifikasi sesi autentikasi..."}
                    </p>
                  </div>
                  <Link
                    href="/login"
                    className="inline-flex h-8 items-center rounded-lg border border-[#DCE6F7] bg-white px-3 text-xs font-semibold text-[#1545AB] hover:bg-[#EEF4FF]"
                  >
                    Ganti Akun
                  </Link>
                </div>
              </div>

              <div className="sabda-card p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="size-4 text-[#1545AB]" />
                    <h3 className="font-heading text-base font-bold text-[#0B1F4B]">
                      Daftar Akun Keluarga dan Admin
                    </h3>
                  </div>
                  <StatusBadge variant={usersSource === "postgres" ? "live" : "simulasi"}>
                    {usersSource === "postgres" ? "PostgreSQL" : "Demo Fallback"}
                  </StatusBadge>
                </div>

                <div className="divide-y divide-[#E4E9F2] rounded-xl border border-[#E4E9F2]">
                  {familyUsers.map((u) => (
                    <div
                      key={u.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0B1F4B]">
                          {u.name}
                          <span className="ml-1.5 font-normal text-[#64708A]">
                            {u.relation}
                          </span>
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[#64708A]">
                          {u.email}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center justify-end gap-2">
                        <StatusBadge
                          variant={u.role === "admin" ? "live" : "success"}
                          className="min-w-[84px] justify-center"
                        >
                          {u.role === "admin" ? "Admin" : "Keluarga"}
                        </StatusBadge>
                        {isAdmin && (
                          u.email !== "ayah@sabda.id" ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              aria-label={`Hapus ${u.name}`}
                              className="inline-flex w-[76px] items-center justify-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-semibold text-[#DC2626] transition-colors hover:bg-[#FEE2E2]"
                            >
                              <Trash2 className="size-3.5 shrink-0" />
                              <span>Hapus</span>
                            </button>
                          ) : (
                            <span
                              aria-hidden="true"
                              className="inline-block w-[76px]"
                            />
                          )
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="sabda-card flex flex-col justify-between p-6 lg:col-span-5">
              {isAdmin ? (
                <form onSubmit={handleCreateUser} className="space-y-4">
                  <div>
                    <h3 className="font-heading text-base font-bold text-[#0B1F4B]">
                      Tambah Anggota Keluarga
                    </h3>
                    <p className="mt-0.5 text-xs text-[#64708A]">
                      Akun baru langsung tersimpan di PostgreSQL dengan hash kata
                      sandi aman.
                    </p>
                  </div>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold text-[#0B1F4B]">
                        Nama Lengkap
                      </Label>
                      <Input
                        placeholder="Contoh: Raka Wijaya"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        className="h-10 rounded-xl bg-[#F9FBFF] text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold text-[#0B1F4B]">
                        Hubungan Keluarga
                      </Label>
                      <Input
                        placeholder="Contoh: Orang Tua / Kerabat"
                        value={newRelation}
                        onChange={(e) => setNewRelation(e.target.value)}
                        className="h-10 rounded-xl bg-[#F9FBFF] text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold text-[#0B1F4B]">
                        Email Akun
                      </Label>
                      <Input
                        type="email"
                        placeholder="contoh@sabda.id"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        className="h-10 rounded-xl bg-[#F9FBFF] text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold text-[#0B1F4B]">
                        Kata Sandi
                      </Label>
                      <Input
                        type="password"
                        placeholder="Minimal 4 karakter"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="h-10 rounded-xl bg-[#F9FBFF] text-xs"
                      />
                    </div>
                  </div>
                  <Button
                    type="submit"
                    disabled={savingUser}
                    className="btn-grad h-10 w-full rounded-xl text-xs font-semibold"
                  >
                    <Plus className="mr-1.5 size-3.5" />
                    {savingUser ? "Menyimpan..." : "Tambah Anggota Keluarga"}
                  </Button>
                </form>
              ) : (
                <div className="space-y-3">
                  <h3 className="font-heading text-base font-bold text-[#0B1F4B]">
                    Manajemen Akun Keluarga
                  </h3>
                  <p className="rounded-xl border border-[#DCE6F7] bg-[#F7FAFF] p-4 text-xs leading-relaxed text-[#4B587A]">
                    Penambahan atau penghapusan akun anggota rumah hanya dapat
                    dilakukan oleh <strong className="text-[#0B1F4B]">Suami (Admin Rumah)</strong>{" "}
                    untuk menjaga keamanan sistem SABDA.
                  </p>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Tab 3: Preferensi Aplikasi (Full-width 2-column grid) */}
        <TabsContent value="preferensi">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="sabda-card p-6 space-y-5 lg:col-span-6">
              <h3 className="font-heading text-base font-bold text-[#0B1F4B]">
                Sumber Data dan Polling
              </h3>

              {/* Mode Sumber Data: Live / Demo */}
              <div className="space-y-3 border-b border-[#E4E9F2] pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#0B1F4B]">
                      Mode Sumber Data
                    </p>
                    <p className="text-xs text-[#64708A]">
                      Default berjalan di Mode Live. Jika koneksi Live gagal,
                      sistem otomatis beralih ke Mode Demo.
                    </p>
                  </div>
                  {user && !isAdmin && (
                    <StatusBadge variant="neutral">Khusus Admin</StatusBadge>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      {
                        id: "live" as DataSourceMode,
                        title: "Live",
                        desc: "PostgreSQL dan ESP32 V1",
                      },
                      {
                        id: "demo" as DataSourceMode,
                        title: "Demo",
                        desc: "Simulasi Lokal",
                      },
                    ]
                  ).map((opt) => {
                    const active = dataSourceMode === opt.id;
                    const disabled = Boolean(user && !isAdmin);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => setDataSourceMode(opt.id)}
                        className={`flex flex-col items-center justify-center rounded-xl border p-3.5 text-center transition-colors ${
                          active
                            ? "border-[#1545AB] bg-[#EEF5FF]"
                            : "border-[#E4E9F2] bg-white hover:bg-[#F7F9FC]"
                        } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
                      >
                        <p className="text-xs font-bold text-[#0B1F4B]">
                          {opt.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#64708A]">
                          {opt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#0B1F4B]">
                    Interval Polling Sensor
                  </p>
                  <p className="text-xs text-[#64708A]">
                    Sesuai arsitektur SABDA: pembaruan periodik tiap 5 detik.
                  </p>
                </div>
                <StatusBadge variant="live">5 detik (Live)</StatusBadge>
              </div>
            </div>

            <div className="sabda-card p-6 space-y-5 lg:col-span-6">
              <h3 className="font-heading text-base font-bold text-[#0B1F4B]">
                Jaringan Perangkat dan Pengujian
              </h3>

              <div className="space-y-2.5 border-b border-[#E4E9F2] pb-5">
                <div>
                  <Label
                    htmlFor="s3IpAddress"
                    className="text-sm font-semibold text-[#0B1F4B]"
                  >
                    IP Address ESP32-S3 SABDA (Ping Wi-Fi Lokal)
                  </Label>
                  <p className="mt-0.5 text-xs text-[#64708A]">
                    Isi IP lokal ESP32-S3 dari hotspot (contoh: 192.168.161.134)
                    untuk memantau status Online atau Offline lewat ping lokal.
                  </p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    id="s3IpAddress"
                    disabled={Boolean(user && !isAdmin)}
                    placeholder="Contoh: 192.168.161.134"
                    value={settings.s3IpAddress}
                    onChange={(e) =>
                      updateSettings({ s3IpAddress: e.target.value })
                    }
                    className="h-10 rounded-xl font-mono text-sm"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={Boolean(user && !isAdmin)}
                    onClick={() => {
                      updateSettings({ s3IpAddress: settings.s3IpAddress.trim() });
                      toast.success("IP ESP32-S3 disimpan", {
                        description: settings.s3IpAddress.trim()
                          ? `Dashboard akan memantau ping ke ${settings.s3IpAddress.trim()} tiap 5 detik.`
                          : "Pengecekan ping ESP32-S3 dinonaktifkan.",
                      });
                    }}
                    className="rounded-xl shrink-0"
                  >
                    Simpan IP
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#0B1F4B]">
                    Simulasikan Perintah Gagal
                  </p>
                  <p className="text-xs text-[#64708A]">
                    Aktifkan khusus pengujian untuk melihat tampilan status gagal
                    pada perintah lampu.
                  </p>
                </div>
                <Switch
                  checked={settings.simulateCommandFailure}
                  disabled={Boolean(user && !isAdmin)}
                  onCheckedChange={(checked) =>
                    updateSettings({ simulateCommandFailure: checked })
                  }
                  aria-label="Toggle simulasikan perintah gagal"
                />
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Tab 4: Notifikasi (Full-width 3-column grid) */}
        <TabsContent value="notifikasi">
          <div className="sabda-card p-6 space-y-5">
            <div>
              <h3 className="font-heading text-base font-bold text-[#0B1F4B]">
                Preferensi Notifikasi Toast
              </h3>
              <p className="mt-0.5 text-xs text-[#64708A]">
                Atur jenis pemberitahuan yang muncul di sudut layar saat menggunakan
                dashboard SABDA.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E4E9F2] bg-[#F8FAFF] p-4">
                <div>
                  <p className="text-sm font-semibold text-[#0B1F4B]">
                    Perubahan Status Lampu
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#64708A]">
                    Tampilkan toast konfirmasi saat perintah lampu berhasil dieksekusi.
                  </p>
                </div>
                <div className="flex items-center justify-between border-t border-[#E4E9F2] pt-3">
                  <span className="text-xs font-medium text-[#64708A]">
                    {settings.notifyLampChanges ? "Aktif" : "Nonaktif"}
                  </span>
                  <Switch
                    checked={settings.notifyLampChanges}
                    onCheckedChange={(checked) =>
                      updateSettings({ notifyLampChanges: checked })
                    }
                    aria-label="Notifikasi perubahan status lampu"
                  />
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E4E9F2] bg-[#F8FAFF] p-4">
                <div>
                  <p className="text-sm font-semibold text-[#0B1F4B]">
                    Peringatan Sensor DHT22
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#64708A]">
                    Beri tahu saat status sensor berubah menjadi gangguan atau terputus.
                  </p>
                </div>
                <div className="flex items-center justify-between border-t border-[#E4E9F2] pt-3">
                  <span className="text-xs font-medium text-[#64708A]">
                    {settings.notifySensorAlert ? "Aktif" : "Nonaktif"}
                  </span>
                  <Switch
                    checked={settings.notifySensorAlert}
                    onCheckedChange={(checked) =>
                      updateSettings({ notifySensorAlert: checked })
                    }
                    aria-label="Notifikasi peringatan sensor"
                  />
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E4E9F2] bg-[#F8FAFF] p-4">
                <div>
                  <p className="text-sm font-semibold text-[#0B1F4B]">
                    Status Koneksi Perangkat
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#64708A]">
                    Pemberitahuan perubahan status koneksi node ESP32 V1 dan ESP32-S3.
                  </p>
                </div>
                <div className="flex items-center justify-between border-t border-[#E4E9F2] pt-3">
                  <span className="text-xs font-medium text-[#64708A]">
                    {settings.notifyDeviceConnection ? "Aktif" : "Nonaktif"}
                  </span>
                  <Switch
                    checked={settings.notifyDeviceConnection}
                    onCheckedChange={(checked) =>
                      updateSettings({ notifyDeviceConnection: checked })
                    }
                    aria-label="Notifikasi koneksi perangkat"
                  />
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Tab 5: Tentang SABDA (Full-width 2-column grid) */}
        <TabsContent value="tentang">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="sabda-card p-6 space-y-5 lg:col-span-7">
              <SabdaLogo showTagline size="md" />
              <p className="text-sm leading-relaxed text-[#64708A]">
                <strong className="text-[#0B1F4B]">
                  SABDA (Smart AI-Based Device Assistant)
                </strong>{" "}
                adalah prototipe sistem rumah pintar berbasis AI Voice Assistant
                dan IoT yang memadukan ESP32-S3 (firmware Xiaozhi bawaan) dengan
                ESP32 V1 (3 lampu LED GPIO dan sensor DHT22) serta basis data
                PostgreSQL.
              </p>
              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-xl border border-[#E4E9F2] bg-[#F7F9FC] p-3.5">
                  <dt className="text-[#64708A]">Institusi</dt>
                  <dd className="mt-1 font-semibold text-[#0B1F4B]">
                    Prodi Sistem Informasi, FST UIN Sunan Ampel Surabaya
                  </dd>
                </div>
                <div className="rounded-xl border border-[#E4E9F2] bg-[#F7F9FC] p-3.5">
                  <dt className="text-[#64708A]">Mata Kuliah dan Pengampu</dt>
                  <dd className="mt-1 font-semibold text-[#0B1F4B]">
                    Internet of Things (Muhammad Andik Izzuddin, M.T)
                  </dd>
                </div>
              </dl>
            </div>

            <div className="sabda-card p-6 space-y-4 lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1545AB]">
                Tim Pengembang (Kelompok 3)
              </p>
              <ul className="space-y-2 text-xs">
                {[
                  { name: "Erridho Ramadhani Setiawan", nim: "09040624085" },
                  { name: "Che Mezofiona Azzahra", nim: "09040624083" },
                  { name: "Afifah Nur Farida", nim: "09020624020" },
                  { name: "Hilwa Ainindhiska Aisyah", nim: "09020624034" },
                  { name: "Ammar Arifin", nim: "09040624081" },
                ].map((member) => (
                  <li
                    key={member.nim}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 border border-[#E4E9F2]"
                  >
                    <span className="font-medium text-[#0B1F4B] truncate">
                      {member.name}
                    </span>
                    <span className="font-mono text-[11px] text-[#64708A] shrink-0">
                      {member.nim}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
