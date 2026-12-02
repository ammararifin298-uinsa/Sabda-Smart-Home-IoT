import { formatDistanceToNow } from "date-fns";
import { id as idLocale } from "date-fns/locale";

const WIB_TZ = "Asia/Jakarta";

/**
 * Menghasilkan timestamp ISO 8601 dengan zona waktu +07:00 (WIB)
 * sesuai kontrak packages/contracts/openapi/sabda.yaml.
 */
export function toWibIsoString(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const wibOffsetMs = 7 * 60 * 60 * 1000;
  const wib = new Date(
    date.getTime() + date.getTimezoneOffset() * 60_000 + wibOffsetMs
  );
  const year = wib.getFullYear();
  const month = pad(wib.getMonth() + 1);
  const day = pad(wib.getDate());
  const hours = pad(wib.getHours());
  const minutes = pad(wib.getMinutes());
  const seconds = pad(wib.getSeconds());
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}+07:00`;
}

export function formatTimeShort(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      timeZone: WIB_TZ,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
      .format(new Date(iso))
      .replace(".", ":");
  } catch {
    return "--:--";
  }
}

export function formatTimeWithSeconds(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      timeZone: WIB_TZ,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    })
      .format(new Date(iso))
      .replace(/\./g, ":");
  } catch {
    return "--:--:--";
  }
}

export function formatDateTimeFull(iso: string): string {
  try {
    const d = new Date(iso);
    const datePart = new Intl.DateTimeFormat("id-ID", {
      timeZone: WIB_TZ,
      weekday: "long",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(d);
    const timePart = formatTimeWithSeconds(iso);
    return `${datePart}, ${timePart}`;
  } catch {
    return "-";
  }
}

export function formatDateHeader(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: WIB_TZ,
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatRelativeIndonesian(iso: string): string {
  try {
    return formatDistanceToNow(new Date(iso), {
      addSuffix: true,
      locale: idLocale,
    });
  } catch {
    return "baru saja";
  }
}

export function formatUpdatedSecondsAgo(
  lastUpdatedMs: number,
  nowMs: number
): string {
  const diffSec = Math.max(0, Math.floor((nowMs - lastUpdatedMs) / 1000));
  if (diffSec < 2) return "Diperbarui baru saja";
  if (diffSec < 60) return `Diperbarui ${diffSec} detik lalu`;
  const mins = Math.floor(diffSec / 60);
  return `Diperbarui ${mins} menit lalu`;
}

export function formatUptime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours} jam ${mins} menit`;
  return `${mins} menit`;
}
