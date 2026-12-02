"use client";

/**
 * Mengembalikan false langsung agar perpindahan antar halaman dashboard instan
 * tanpa jeda skeleton buatan.
 */
export function usePageLoading(_delayMs: number = 0): boolean {
  return false;
}
