"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  ChevronDown,
  Home,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SabdaLogo } from "@/components/branding/sabda-logo";
import { StatusBadge } from "@/components/ui/status-badge";
import { Enter, SoundBars, WaveDecor } from "@/components/ui/motion-kit";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  DASHBOARD_NAV_GROUPS,
  DASHBOARD_NAV_ITEMS,
  getNavItemByPath,
} from "@/components/layout/dashboard-nav";
import { useDeviceState } from "@/hooks/use-device-state";
import { useAuth } from "@/hooks/use-auth";
import { formatTimeShort } from "@/lib/time";
import type { DataSourceMode } from "@/types/sabda";

function SidebarNavList({
  pathname,
  collapsed = false,
  onNavigate,
}: {
  pathname: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Navigasi utama dashboard" className="flex flex-col gap-4">
      {DASHBOARD_NAV_GROUPS.map((groupName) => {
        const groupItems = DASHBOARD_NAV_ITEMS.filter(
          (item) => item.group === groupName
        );
        return (
          <div key={groupName} className="flex flex-col gap-1">
            {!collapsed && (
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#8591AD]">
                {groupName}
              </p>
            )}
            {groupItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FFF]/40",
                    collapsed && "justify-center px-2",
                    active
                      ? "nav-active"
                      : "text-[#4B587A] hover:bg-[#EEF3FC] hover:text-[#0B1F4B]"
                  )}
                >
                  <Icon
                    className={cn(
                      "size-[18px] shrink-0",
                      active
                        ? "text-white"
                        : "text-[#64708A] group-hover:text-[#1D5FFF]"
                    )}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState<string[]>([]);
  const {
    activities,
    settings,
    sensorStatus,
    isSimulated,
    backendConnected,
    dataSourceMode,
    setDataSourceMode,
    retrySensorSync,
  } = useDeviceState();
  const { user, isAdmin, logout } = useAuth();
  const currentNav = getNavItemByPath(pathname);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("sabda_read_notifs");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setReadNotifIds(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  const recentNotifs = activities.slice(0, 5);
  const readSet = new Set(readNotifIds);
  const unreadCount = recentNotifs.filter((a) => !readSet.has(a.id)).length;
  const hasUnreadNotifs = unreadCount > 0;

  const persistReadIds = (nextIds: string[]) => {
    const trimmed = Array.from(new Set(nextIds)).slice(-100);
    setReadNotifIds(trimmed);
    try {
      window.localStorage.setItem("sabda_read_notifs", JSON.stringify(trimmed));
    } catch {
      // ignore
    }
  };

  const markNotifRead = (id: string) => {
    persistReadIds([...readNotifIds, id]);
  };

  const markAllNotifsRead = () => {
    persistReadIds([...readNotifIds, ...activities.map((a) => a.id)]);
    toast.success("Semua notifikasi ditandai sudah dibaca");
  };

  const displayName = user?.name ?? settings.profileName;
  const displayRole = user?.relation ?? "Pengguna";
  const displayEmail = user?.email ?? "";
  const canSwitchMode = isAdmin;

  const initials = displayName
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setLogoutDialogOpen(false);
      toast.success("Berhasil keluar dari akun SABDA");
      router.replace("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-page-grad text-[#0B1F4B]">
      {/* Desktop Sidebar (>1024px): 232px */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[232px] flex-col overflow-hidden border-r border-[#E4EBF7] bg-white/90 lg:flex">
        <div className="flex h-[88px] items-center px-5">
          <Link href="/" aria-label="Kembali ke beranda SABDA">
            <SabdaLogo size="md" showTagline tagline="Smart Home Assistant" />
          </Link>
        </div>

        <div className="relative z-10 flex-1 overflow-y-auto px-3 py-2">
          <SidebarNavList pathname={pathname} />
        </div>

        {/* Dekorasi gelombang + wordmark footer seperti mockup */}
        <div className="relative px-4 pb-5 pt-8">
          <WaveDecor className="absolute inset-x-0 bottom-6 h-32 w-[140%] opacity-75" />
          <div className="relative z-10 flex flex-col items-center text-center">
            <SoundBars className="text-[#1D5FFF]" height={22} bars={7} />
            <p className="mt-2 font-heading text-lg font-extrabold tracking-tight text-[#0B1F4B]">
              SABDA
            </p>
            <p className="mt-0.5 text-xs leading-snug text-[#4B587A]">
              Asisten rumah pintar
              <br />
              berbasis AI dan IoT
            </p>
            <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#E6F8EC] px-3 py-1 text-xs font-semibold text-[#16A34A]">
              <span className="relative flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#16A34A] opacity-50" />
                <span className="relative inline-flex size-2 rounded-full bg-[#16A34A]" />
              </span>
              {sensorStatus === "disconnected" ? "Node Terputus" : "Sistem Online"}
            </span>
            <span className="mt-1.5 text-[10px] font-medium text-[#7C5CFF]">
              {!isSimulated && backendConnected ? "Mode Live (PostgreSQL)" : "Mode Demo"}
            </span>
          </div>
        </div>
      </aside>

      {/* Tablet Sidebar (640px - 1024px): Icon only */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[72px] flex-col border-r border-[#E4E9F2] bg-white sm:flex lg:hidden">
        <div className="flex h-16 items-center justify-center border-b border-[#E4E9F2]">
          <Link href="/" aria-label="Kembali ke beranda SABDA">
            <SabdaLogo compact size="sm" />
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto px-2 py-4">
          <SidebarNavList pathname={pathname} collapsed />
        </div>
        <div className="flex flex-col items-center gap-2 border-t border-[#E4E9F2] py-4">
          <span
            className={cn(
              "size-2.5 rounded-full",
              sensorStatus === "disconnected" ? "bg-[#DC2626]" : "bg-[#16A34A]"
            )}
            title="Status Sistem (Simulasi)"
          />
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col sm:pl-[72px] lg:pl-[232px]">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex min-h-[64px] items-center justify-between gap-2 border-b border-[#E4EBF7]/70 bg-white/85 px-3.5 py-2.5 backdrop-blur-md sm:min-h-[76px] sm:gap-3 sm:border-transparent sm:bg-white/70 sm:px-6 sm:py-3">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            {/* Mobile Drawer Trigger (<640px) */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-9 shrink-0 rounded-xl border-[#DCE6F7] bg-white sm:hidden"
                    aria-label="Buka menu navigasi"
                  />
                }
              >
                <Menu className="size-4 text-[#0B1F4B]" />
              </SheetTrigger>
              <SheetContent
                side="left"
                className="flex flex-col gap-0 bg-white p-0"
              >
                <SheetHeader className="border-b border-[#E4E9F2] px-4 py-3.5 text-left">
                  <SheetTitle>
                    <SabdaLogo size="sm" />
                  </SheetTitle>
                </SheetHeader>
                <div className="flex-1 overflow-y-auto px-3 py-3">
                  <SidebarNavList
                    pathname={pathname}
                    onNavigate={() => setMobileOpen(false)}
                  />
                </div>
                <div className="space-y-2.5 border-t border-[#E4E9F2] p-3.5">
                  {canSwitchMode && (
                    <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#DCE6F7] bg-[#F7F9FC] p-0.5">
                      {(["live", "demo"] as DataSourceMode[]).map((mode) => {
                        const active = dataSourceMode === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setDataSourceMode(mode)}
                            className={cn(
                              "rounded-lg py-1.5 text-[11px] font-bold transition-colors",
                              active
                                ? mode === "demo"
                                  ? "bg-[#7C5CFF] text-white"
                                  : "bg-[#1545AB] text-white"
                                : "text-[#64708A]"
                            )}
                          >
                            {mode === "live" ? "Live" : "Demo"}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <StatusBadge
                    variant={
                      dataSourceMode === "demo" || isSimulated || !backendConnected
                        ? "simulasi"
                        : "live"
                    }
                    dot
                    className="w-full justify-center text-[11px]"
                  >
                    {dataSourceMode === "demo" || isSimulated || !backendConnected
                      ? "Mode Demo"
                      : "Live ESP32 V1"}
                  </StatusBadge>
                </div>
              </SheetContent>
            </Sheet>

            <div className="min-w-0">
              <h1 className="truncate font-heading text-base font-extrabold text-[#0B1F4B] sm:text-[28px]">
                <span className="sm:hidden">{currentNav.mobileTitle}</span>
                <span className="hidden sm:inline">{currentNav.pageTitle}</span>
              </h1>
              <p className="mt-0.5 hidden truncate text-sm text-[#4B587A] sm:block">
                {currentNav.pageSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3">
            {/* Switcher Live / Demo (terlihat di Mobile & Desktop untuk Admin) */}
            {canSwitchMode && (
              <div
                role="group"
                aria-label="Mode sumber data"
                className="inline-flex items-center rounded-full border border-[#DCE6F7] bg-[#F7F9FC] p-0.5"
              >
                {(["live", "demo"] as DataSourceMode[]).map((mode) => {
                  const active = dataSourceMode === mode;
                  const label = mode === "live" ? "Live" : "Demo";
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setDataSourceMode(mode)}
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors sm:px-3",
                        active
                          ? mode === "demo"
                            ? "bg-[#7C5CFF] text-white shadow-xs"
                            : "bg-[#1545AB] text-white shadow-xs"
                          : "text-[#64708A] hover:text-[#0B1F4B]"
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Status badges */}
            <StatusBadge
              variant={
                dataSourceMode === "demo" || isSimulated || !backendConnected
                  ? "simulasi"
                  : sensorStatus === "disconnected"
                    ? "danger"
                    : "live"
              }
              dot
              className="hidden sm:inline-flex"
            >
              {dataSourceMode === "demo" || isSimulated || !backendConnected
                ? "Mode Demo"
                : "Live ESP32 V1"}
            </StatusBadge>

            {/* Notifications Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    className="relative size-10 rounded-full border-[#E4EBF7] bg-white shadow-[0_6px_16px_-8px_rgba(29,95,255,0.4)] hover:bg-[#F7F9FC]"
                    aria-label="Notifikasi terbaru"
                  />
                }
              >
                <Bell className="size-4 text-[#0B1F4B]" />
                {hasUnreadNotifs && (
                  <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-[#DC2626]" />
                )}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 bg-white p-2">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="flex items-center justify-between gap-2 px-2 py-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-heading text-xs font-semibold text-[#0B1F4B]">
                        Notifikasi Terbaru
                      </span>
                      <StatusBadge
                        variant={
                          !isSimulated && backendConnected ? "live" : "simulasi"
                        }
                        className="text-[10px]"
                      >
                        {!isSimulated && backendConnected ? "Live" : "Demo"}
                      </StatusBadge>
                    </div>
                    {hasUnreadNotifs && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          markAllNotifsRead();
                        }}
                        className="text-[11px] font-semibold text-[#1545AB] hover:underline"
                      >
                        Tandai dibaca
                      </button>
                    )}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {recentNotifs.length === 0 ? (
                    <div className="px-2.5 py-4 text-center text-xs text-[#64708A]">
                      Belum ada notifikasi.
                    </div>
                  ) : (
                    recentNotifs.map((act) => {
                      const isRead = readSet.has(act.id);
                      return (
                        <DropdownMenuItem
                          key={act.id}
                          onClick={() => {
                            markNotifRead(act.id);
                            router.push("/dashboard/history");
                          }}
                          className={cn(
                            "flex flex-col items-start gap-0.5 rounded-lg px-2.5 py-2 cursor-pointer",
                            !isRead && "bg-[#F3F8FF]"
                          )}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span
                              className={cn(
                                "text-xs line-clamp-1",
                                isRead
                                  ? "font-normal text-[#4B587A]"
                                  : "font-semibold text-[#0B1F4B]"
                              )}
                            >
                              {act.title}
                            </span>
                            {!isRead && (
                              <span className="size-1.5 shrink-0 rounded-full bg-[#1545AB]" />
                            )}
                          </div>
                          <span className="text-[11px] text-[#64708A]">
                            {formatTimeShort(act.timestamp)} WIB
                          </span>
                        </DropdownMenuItem>
                      );
                    })
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => router.push("/dashboard/history")}
                    className="justify-center text-xs font-medium text-[#1D5FFF] cursor-pointer"
                  >
                    Lihat semua aktivitas
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Admin Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    className="flex h-10 items-center gap-2.5 rounded-xl px-2 hover:bg-[#F0F4FA]"
                  />
                }
              >
                <div className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-[#1D5FFF] to-[#7C5CFF] text-sm font-bold text-white">
                  {initials.slice(0, 1) || "A"}
                </div>
                <div className="hidden text-left md:block">
                  <p className="text-xs font-semibold leading-tight text-[#0B1F4B]">
                    {displayName}
                  </p>
                  <p className="text-[11px] leading-tight text-[#64708A]">
                    {displayRole}
                  </p>
                </div>
                <ChevronDown className="hidden size-3.5 text-[#64708A] md:block" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-white p-1.5">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="px-2 py-1.5 text-xs text-[#64708A]">
                    <p className="font-semibold text-[#0B1F4B]">{displayName}</p>
                    <p className="text-[11px]">{displayEmail}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => router.push("/dashboard/settings")}
                    className="cursor-pointer rounded-lg"
                  >
                    <User className="mr-2 size-4 text-[#64708A]" />
                    Profil dan Akun
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => router.push("/dashboard/settings")}
                    className="cursor-pointer rounded-lg"
                  >
                    <Settings className="mr-2 size-4 text-[#64708A]" />
                    Pengaturan
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => router.push("/")}
                    className="cursor-pointer rounded-lg"
                  >
                    <Home className="mr-2 size-4 text-[#64708A]" />
                    Halaman Publik
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setLogoutDialogOpen(true)}
                    className="cursor-pointer rounded-lg text-[#DC2626] focus:text-[#DC2626]"
                  >
                    <LogOut className="mr-2 size-4" />
                    Keluar Akun
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Main Content */}
        <main className="flex-1 px-3.5 pt-4 pb-24 sm:p-6">
          <div className="mx-auto max-w-[1400px] space-y-4">
            {/* Banner status mode sumber data */}
            {dataSourceMode === "demo" ? (
              <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#DDD6FE] bg-[#F8F6FF] px-3.5 py-2.5 text-xs text-[#4C3B99] sm:px-4 sm:py-3">
                <p className="min-w-0 leading-snug sm:leading-relaxed">
                  <strong className="font-bold text-[#0B1F4B]">
                    Mode Demo aktif.
                  </strong>{" "}
                  <span className="sm:hidden">
                    Simulasi lokal sensor dan 3 lampu aktif.
                  </span>
                  <span className="hidden sm:inline">
                    Tampilan sensor dan kontrol 3 lampu menggunakan simulasi lokal.
                    Klik Coba Live untuk menyambungkan kembali ke ESP32 V1.
                  </span>
                </p>
                {canSwitchMode && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setDataSourceMode("live")}
                    className="h-8 shrink-0 whitespace-nowrap rounded-lg border-[#7C5CFF]/30 bg-white px-2.5 text-[11px] font-semibold text-[#0B1F4B] hover:bg-[#EFEAFF] sm:px-3 sm:text-xs"
                  >
                    <RefreshCw className="mr-1.5 size-3.5" />
                    Coba Live
                  </Button>
                )}
              </div>
            ) : (
              (!backendConnected || isSimulated) && (
                <div
                  role="alert"
                  className="flex flex-col gap-3 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#D97706]" />
                    <p className="leading-relaxed">
                      <strong className="font-bold text-[#0B1F4B]">
                        Menunggu data dari ESP32 V1.
                      </strong>{" "}
                      Backend dan PostgreSQL terhubung, tampilan sementara
                      menggunakan Mode Demo sampai telemetri masuk.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={retrySensorSync}
                    className="h-8 shrink-0 self-end rounded-lg border-[#F59E0B]/40 bg-white text-xs font-semibold text-[#0B1F4B] hover:bg-[#FEF3C7] sm:self-center"
                  >
                    <RefreshCw className="mr-1.5 size-3.5" />
                    Sinkron Live
                  </Button>
                </div>
              )
            )}

            <Enter key={pathname}>{children}</Enter>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (<640px) */}
      <nav
        aria-label="Navigasi cepat mobile"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#DCE6F7] bg-white/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden"
      >
        <div className="grid grid-cols-5 gap-1">
          {DASHBOARD_NAV_ITEMS.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            const shortLabel =
              item.href === "/dashboard"
                ? "Beranda"
                : item.href.includes("sensors")
                  ? "Sensor"
                  : item.href.includes("control")
                    ? "Kontrol"
                    : item.href.includes("assistant")
                      ? "Asisten"
                      : "Riwayat";
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition-colors",
                  active
                    ? "bg-[#EEF5FF] text-[#1545AB]"
                    : "text-[#64708A] hover:text-[#0B1F4B]"
                )}
              >
                <Icon className="size-4" />
                <span className="truncate">{shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Dialog Konfirmasi Keluar Akun */}
      <Dialog open={logoutDialogOpen} onOpenChange={setLogoutDialogOpen}>
        <DialogContent className="rounded-2xl border border-[#DCE6F7] bg-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold text-[#0B1F4B]">
              Keluar dari Akun SABDA?
            </DialogTitle>
            <DialogDescription className="text-sm text-[#64708A]">
              Apakah Anda yakin ingin keluar dari sesi{" "}
              <strong className="font-semibold text-[#0B1F4B]">
                {displayName} ({displayRole})
              </strong>
              ? Anda perlu masuk kembali untuk mengakses dashboard.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 bg-[#F7FAFF]">
            <Button
              type="button"
              variant="outline"
              disabled={loggingOut}
              onClick={() => setLogoutDialogOpen(false)}
              className="rounded-xl border-[#DCE6F7] bg-white text-xs font-semibold text-[#0B1F4B]"
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={loggingOut}
              onClick={handleConfirmLogout}
              className="rounded-xl bg-[#DC2626] text-xs font-semibold text-white hover:bg-[#B91C1C]"
            >
              <LogOut className="mr-1.5 size-3.5" />
              {loggingOut ? "Keluar..." : "Ya, Keluar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
