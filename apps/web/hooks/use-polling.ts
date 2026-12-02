"use client";

import { useEffect, useRef } from "react";

/**
 * Hook polling periodik (default 5000 ms) sesuai arsitektur polling dashboard SABDA.
 */
export function usePolling(
  callback: () => void,
  intervalMs: number = 5000,
  enabled: boolean = true
) {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled || intervalMs <= 0) return;

    const timer = window.setInterval(() => {
      savedCallback.current();
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [intervalMs, enabled]);
}
