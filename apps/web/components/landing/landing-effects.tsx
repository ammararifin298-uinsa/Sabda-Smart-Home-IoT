"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Lottie } from "lottie-react";
import { annotate } from "rough-notation";
import type { RoughAnnotationType } from "rough-notation/lib/model";
import { VOICE_WAVE_LOTTIE } from "@/data/voice-wave-lottie";

/**
 * Vanta.js NET background strictly for desktop (>=768px) with graceful WebGL fallback
 * and prefers-reduced-motion guard.
 */
export function VantaHeroBg() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof window === "undefined") return;

    // Skip on mobile or when user prefers reduced motion
    if (window.innerWidth < 768) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let vantaEffect: { destroy?: () => void } | null = null;
    let cancelled = false;

    async function initVanta() {
      try {
        const THREE = await import("three");
        // Vanta expects window.THREE or THREE passed in options
        const vantaModule = (await import(
          "vanta/dist/vanta.net.min"
        )) as unknown as {
          default?: (opts: Record<string, unknown>) => { destroy?: () => void };
        };
        const NET = vantaModule.default ?? (vantaModule as unknown as (opts: Record<string, unknown>) => { destroy?: () => void });
        if (cancelled || !containerRef.current || typeof NET !== "function") return;

        vantaEffect = NET({
          el: containerRef.current,
          THREE,
          mouseControls: true,
          touchControls: false,
          gyroControls: false,
          minHeight: 200.0,
          minWidth: 200.0,
          scale: 1.0,
          scaleMobile: 1.0,
          color: 0x60a5fa,
          backgroundColor: 0x0b2363,
          backgroundAlpha: 0.0,
          points: 7.0,
          maxDistance: 19.0,
          spacing: 21.0,
          showDots: true,
        });
      } catch {
        // Fallback silently to the CSS Cobalt Blue gradient
      }
    }

    initVanta();

    return () => {
      cancelled = true;
      try {
        vantaEffect?.destroy?.();
      } catch {
        // ignore cleanup error
      }
    };
  }, []);

  return (
    <>
      <div
        ref={containerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden opacity-30 md:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-[#0B2363]/80 via-[#0E2E7A]/45 to-transparent md:block"
      />
    </>
  );
}

/**
 * Rough Notation animated highlight/underline triggered once visible.
 */
export function RoughHighlight({
  children,
  type = "underline",
  color = "#7DD3FC",
  strokeWidth = 2,
  padding = 3,
}: {
  children: ReactNode;
  type?: RoughAnnotationType;
  color?: string;
  strokeWidth?: number;
  padding?: number;
}) {
  const spanRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = spanRef.current;
    if (!el || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const annotation = annotate(el, {
      type,
      color,
      strokeWidth,
      padding,
      animationDuration: 750,
      multiline: true,
    });

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          annotation.show();
          observer.disconnect();
        }
      },
      { threshold: 0.4 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      annotation.remove();
    };
  }, [type, color, strokeWidth, padding]);

  return (
    <span ref={spanRef} className="inline-block">
      {children}
    </span>
  );
}

/**
 * Local offline-safe Lottie AI Voice Wave decoration (strictly bounded size).
 */
export function SabdaVoiceLottie({
  width = 22,
  height = 14,
}: {
  width?: number;
  height?: number;
}) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center overflow-hidden"
      style={{ width, height }}
    >
      <Lottie
        src={VOICE_WAVE_LOTTIE}
        autoplay
        loop
        style={{ width, height, display: "block" }}
      />
    </span>
  );
}
