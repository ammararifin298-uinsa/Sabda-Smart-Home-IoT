import {
  Activity,
  Bot,
  Cpu,
  History,
  LayoutDashboard,
  Lightbulb,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  pageTitle: string;
  mobileTitle: string;
  pageSubtitle: string;
  group: "Utama" | "Pemantauan dan Kontrol" | "Riwayat dan Sistem";
}

export const DASHBOARD_NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    pageTitle: "Dashboard",
    mobileTitle: "Beranda",
    pageSubtitle: "Ringkasan perangkat, lampu pintar, dan sensor lingkungan SABDA.",
    group: "Utama",
  },
  {
    label: "Sensor Monitoring",
    href: "/dashboard/sensors",
    icon: Activity,
    pageTitle: "Sensor Monitoring",
    mobileTitle: "Sensor",
    pageSubtitle: "Pemantauan suhu dan kelembapan sensor DHT22 dari ESP32 V1.",
    group: "Pemantauan dan Kontrol",
  },
  {
    label: "Smart Device Control",
    href: "/dashboard/control",
    icon: Lightbulb,
    pageTitle: "Smart Device Control",
    mobileTitle: "Kontrol",
    pageSubtitle: "Kontrol 3 lampu ruangan dan pantau status eksekusi perintah.",
    group: "Pemantauan dan Kontrol",
  },
  {
    label: "AI Assistant",
    href: "/dashboard/assistant",
    icon: Bot,
    pageTitle: "AI Assistant",
    mobileTitle: "Asisten AI",
    pageSubtitle: "Konsep antarmuka percakapan asisten suara SABDA (Xiaozhi).",
    group: "Pemantauan dan Kontrol",
  },
  {
    label: "Activity History",
    href: "/dashboard/history",
    icon: History,
    pageTitle: "Activity History",
    mobileTitle: "Riwayat",
    pageSubtitle: "Linimasa aktivitas sensor, kontrol lampu, perintah suara, dan sistem.",
    group: "Riwayat dan Sistem",
  },
  {
    label: "Device Management",
    href: "/dashboard/devices",
    icon: Cpu,
    pageTitle: "Device Management",
    mobileTitle: "Perangkat",
    pageSubtitle: "Informasi dua perangkat keras dalam arsitektur SABDA.",
    group: "Riwayat dan Sistem",
  },
  {
    label: "Settings",
    href: "/dashboard/settings",
    icon: Settings,
    pageTitle: "Settings",
    mobileTitle: "Pengaturan",
    pageSubtitle: "Preferensi aplikasi, profil admin, dan simulasi pengujian.",
    group: "Riwayat dan Sistem",
  },
];

export const DASHBOARD_NAV_GROUPS = [
  "Utama",
  "Pemantauan dan Kontrol",
  "Riwayat dan Sistem",
] as const;

export function getNavItemByPath(pathname: string): NavItem {
  if (pathname === "/dashboard") return DASHBOARD_NAV_ITEMS[0];
  const match = DASHBOARD_NAV_ITEMS.find(
    (item) => item.href !== "/dashboard" && pathname.startsWith(item.href)
  );
  return match ?? DASHBOARD_NAV_ITEMS[0];
}
