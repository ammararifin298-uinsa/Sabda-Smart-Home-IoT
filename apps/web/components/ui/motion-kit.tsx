"use client";

import { motion, type HTMLMotionProps } from "motion/react";
import { cn } from "@/lib/utils";

const EASE = [0.2, 0.8, 0.2, 1] as const;

/** Fade + naik halus saat masuk viewport. */
export function Reveal({
  children,
  delay = 0,
  y = 18,
  className,
  ...rest
}: { delay?: number; y?: number } & HTMLMotionProps<"div">) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.55, delay, ease: EASE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/** Entrance saat mount (untuk halaman dashboard), dengan stagger via delay. */
export function Enter({
  children,
  delay = 0,
  className,
  ...rest
}: { delay?: number } & HTMLMotionProps<"div">) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: EASE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/** Bar gelombang suara beranimasi (ikon suara SABDA). */
export function SoundBars({
  className,
  height = 18,
  bars = 7,
}: {
  className?: string;
  height?: number;
  bars?: number;
}) {
  const heights = [0.45, 0.8, 0.6, 1, 0.7, 0.9, 0.5, 0.75];
  return (
    <span
      aria-hidden="true"
      className={cn("wave-bars inline-flex items-center gap-[3px]", className)}
      style={{ height }}
    >
      {Array.from({ length: bars }).map((_, i) => (
        <span key={i} style={{ height: height * heights[i % heights.length] }} />
      ))}
    </span>
  );
}

/** Dekorasi garis gelombang biru lembut (seperti di mockup). */
export function WaveDecor({
  className,
  flip = false,
}: {
  className?: string;
  flip?: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 800 260"
      fill="none"
      className={cn("pointer-events-none select-none", flip && "-scale-x-100", className)}
    >
      <defs>
        <linearGradient id="wd1" x1="0" y1="0" x2="800" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1D5FFF" stopOpacity="0" />
          <stop offset="0.5" stopColor="#3B9BFF" stopOpacity="0.55" />
          <stop offset="1" stopColor="#06B6D4" stopOpacity="0.15" />
        </linearGradient>
        <linearGradient id="wd2" x1="0" y1="0" x2="800" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#7C5CFF" stopOpacity="0" />
          <stop offset="0.6" stopColor="#7C5CFF" stopOpacity="0.28" />
          <stop offset="1" stopColor="#1D5FFF" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path
          key={i}
          d={`M-20 ${190 - i * 6} C 140 ${60 + i * 10}, 300 ${250 - i * 12}, 470 ${130 + i * 4} S 740 ${30 + i * 14}, 830 ${110 - i * 8}`}
          stroke="url(#wd1)"
          strokeWidth="1.2"
        />
      ))}
      {[0, 1, 2].map((i) => (
        <path
          key={`b${i}`}
          d={`M-20 ${215 - i * 8} C 160 ${110 + i * 10}, 330 ${260 - i * 10}, 500 ${170 + i * 5} S 760 ${70 + i * 12}, 830 ${150 - i * 6}`}
          stroke="url(#wd2)"
          strokeWidth="1.2"
        />
      ))}
    </svg>
  );
}
