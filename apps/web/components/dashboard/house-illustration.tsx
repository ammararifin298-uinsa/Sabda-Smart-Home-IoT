"use client";

import { useState } from "react";
import type { LampKey, LampStateMap } from "@/types/sabda";
import { cn } from "@/lib/utils";

interface HouseIllustrationProps {
  lamps: LampStateMap;
  onRoomClick?: (room: LampKey) => void;
  interactive?: boolean;
  showLabels?: boolean;
  className?: string;
}

/**
 * Komponen rumah miniatur SABDA (3 ruangan: Kamar, Dapur, Ruang Tamu + sensor DHT22).
 * Jika file `public/images/house-miniature.png` tersedia, gambar tersebut ditampilkan
 * sebagai latar dengan overlay indikator status lampu; jika belum ada, fallback otomatis
 * ke ilustrasi arsitektural SVG buatan sendiri.
 */
export function HouseIllustration({
  lamps,
  onRoomClick,
  interactive = false,
  showLabels = true,
  className,
}: HouseIllustrationProps) {
  const [imageAvailable, setImageAvailable] = useState(true);

  const kamarOn = lamps.kamar;
  const dapurOn = lamps.dapur;
  const ruangTamuOn = lamps.ruang_tamu;

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-2xl border border-[#E4E9F2] bg-gradient-to-b from-[#F5F9FF] to-[#EEF4FC]",
        className
      )}
    >
      {/* Slot gambar miniatur (public/images/house-miniature.jpg) */}
      {imageAvailable && (
        <div className="relative">
          <img
            src="/images/house-miniature.jpg"
            alt="Miniatur Rumah Pintar SABDA 3 Ruangan"
            onError={() => setImageAvailable(false)}
            className="block h-full w-full object-cover"
          />
          {/* Pil status per ruangan di bawah tiap ruangan (seperti mockup) */}
          {showLabels && (
            <div className="pointer-events-none absolute inset-x-0 bottom-[7%] grid grid-cols-3 px-[9%]">
              {(
                [
                  ["kamar", "Kamar"],
                  ["dapur", "Dapur"],
                  ["ruang_tamu", "Ruang Tamu"],
                ] as [LampKey, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  tabIndex={interactive ? 0 : -1}
                  aria-label={`Lampu ${label}: ${lamps[key] ? "menyala" : "mati"}`}
                  onClick={() => interactive && onRoomClick?.(key)}
                  className={cn(
                    "mx-auto flex min-w-[88px] flex-col items-center rounded-xl border border-white/80 bg-white/90 px-3 py-1.5 shadow-[0_8px_18px_-8px_rgba(11,31,75,0.35)] transition-transform",
                    interactive && "pointer-events-auto cursor-pointer hover:-translate-y-0.5"
                  )}
                >
                  <span className="text-[11px] font-semibold text-[#0B1F4B]">{label}</span>
                  <span
                    className={cn(
                      "mt-0.5 rounded-md px-2 text-[10px] font-bold transition-colors",
                      lamps[key]
                        ? "bg-[#DCFCE7] text-[#16A34A]"
                        : "bg-[#EEF1F6] text-[#64708A]"
                    )}
                  >
                    {lamps[key] ? "ON" : "OFF"}
                  </span>
                </button>
              ))}
            </div>
          )}
          {/* Redup halus untuk ruangan yang lampunya mati */}
          <div className="pointer-events-none absolute inset-0 grid grid-cols-3 px-[7%] pb-[18%] pt-[26%]">
            {(["kamar", "dapur", "ruang_tamu"] as LampKey[]).map((key) => (
              <div
                key={key}
                className={cn(
                  "mx-1 rounded-md bg-[#0B1F4B] transition-opacity duration-500",
                  lamps[key] ? "opacity-0" : "opacity-[0.16]"
                )}
              />
            ))}
          </div>
        </div>
      )}

      {/* Architectural SVG miniature fallback */}
      {!imageAvailable && (
        <svg
          viewBox="0 0 640 340"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Ilustrasi miniatur rumah SABDA dengan 3 ruangan: Kamar, Dapur, dan Ruang Tamu"
          className="block h-auto w-full"
        >
          <defs>
            <linearGradient id="skyBg" x1="320" y1="0" x2="320" y2="340" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F5F9FF" />
              <stop offset="100%" stopColor="#EAF1FB" />
            </linearGradient>
            <linearGradient id="roofGrad" x1="320" y1="26" x2="320" y2="128" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1E3A6E" />
              <stop offset="100%" stopColor="#0B1F4B" />
            </linearGradient>
            <linearGradient id="warmRoom" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FEF3C7" />
              <stop offset="100%" stopColor="#FFFBEB" />
            </linearGradient>
            <linearGradient id="offRoom" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E2E8F0" />
              <stop offset="100%" stopColor="#F1F5F9" />
            </linearGradient>
            <linearGradient id="lightCone" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Subtle background canvas */}
          <rect width="640" height="340" fill="url(#skyBg)" />

          {/* Platform base */}
          <rect x="44" y="294" width="552" height="16" rx="8" fill="#D6E2F5" />
          <rect x="64" y="286" width="512" height="12" rx="4" fill="#FFFFFF" stroke="#CBD7EC" strokeWidth="1.5" />

          {/* Roof structure */}
          <path d="M58 124L320 26L582 124H58Z" fill="url(#roofGrad)" />
          <path d="M74 124L320 35L566 124H74Z" fill="#274785" fillOpacity="0.35" />
          {/* Attic window + DHT22 sensor badge */}
          <rect x="292" y="64" width="56" height="34" rx="8" fill="#FFFFFF" fillOpacity="0.92" stroke="#CBD7EC" strokeWidth="1.5" />
          <circle cx="308" cy="81" r="4.5" fill="#06B6D4" />
          <text x="318" y="84" fill="#0B1F4B" fontSize="9.5" fontWeight="700" fontFamily="Inter, sans-serif">
            DHT22
          </text>

          {/* Main house exterior frame */}
          <rect x="78" y="124" width="484" height="162" rx="4" fill="#FFFFFF" stroke="#CBD7EC" strokeWidth="2" />

          {/* ROOM 1: KAMAR (Left) */}
          <g
            onClick={() => interactive && onRoomClick?.("kamar")}
            className={interactive ? "cursor-pointer" : undefined}
          >
            <rect
              x="88"
              y="134"
              width="148"
              height="142"
              rx="6"
              fill={kamarOn ? "url(#warmRoom)" : "url(#offRoom)"}
              stroke={kamarOn ? "#F59E0B" : "#CBD5E1"}
              strokeWidth={kamarOn ? "1.6" : "1.2"}
            />
            {/* Ceiling lamp */}
            <line x1="162" y1="134" x2="162" y2="148" stroke="#64708A" strokeWidth="2" />
            <path d="M150 154H174L169 148H155L150 154Z" fill={kamarOn ? "#F59E0B" : "#94A3B8"} />
            {kamarOn && (
              <polygon points="150,154 174,154 218,274 106,274" fill="url(#lightCone)" />
            )}
            {/* Minimalist bed */}
            <rect x="106" y="232" width="96" height="24" rx="5" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.4" />
            <rect x="106" y="218" width="22" height="16" rx="4" fill="#CBD7EC" />
            <rect x="132" y="226" width="66" height="10" rx="3" fill={kamarOn ? "#DBEAFE" : "#E2E8F0"} />
            {/* Side table */}
            <rect x="208" y="238" width="18" height="18" rx="3" fill="#CBD5E1" />
            {/* Window */}
            <rect x="138" y="172" width="48" height="32" rx="4" fill="#FFFFFF" stroke="#CBD7EC" strokeWidth="1.5" />
            <line x1="162" y1="172" x2="162" y2="204" stroke="#CBD7EC" strokeWidth="1.2" />

            {showLabels && (
              <g>
                <rect x="102" y="142" width="52" height="18" rx="6" fill="#FFFFFF" fillOpacity="0.92" />
                <circle cx="112" cy="151" r="3.5" fill={kamarOn ? "#16A34A" : "#94A3B8"} />
                <text x="120" y="154" fill="#0B1F4B" fontSize="9.5" fontWeight="600" fontFamily="Inter, sans-serif">
                  Kamar
                </text>
              </g>
            )}
          </g>

          {/* ROOM 2: DAPUR (Center) */}
          <g
            onClick={() => interactive && onRoomClick?.("dapur")}
            className={interactive ? "cursor-pointer" : undefined}
          >
            <rect
              x="246"
              y="134"
              width="148"
              height="142"
              rx="6"
              fill={dapurOn ? "url(#warmRoom)" : "url(#offRoom)"}
              stroke={dapurOn ? "#F59E0B" : "#CBD5E1"}
              strokeWidth={dapurOn ? "1.6" : "1.2"}
            />
            {/* Ceiling lamp */}
            <line x1="320" y1="134" x2="320" y2="148" stroke="#64708A" strokeWidth="2" />
            <path d="M308 154H332L327 148H313L308 154Z" fill={dapurOn ? "#F59E0B" : "#94A3B8"} />
            {dapurOn && (
              <polygon points="308,154 332,154 378,274 262,274" fill="url(#lightCone)" />
            )}
            {/* Upper cabinets */}
            <rect x="262" y="170" width="52" height="24" rx="4" fill="#FFFFFF" stroke="#CBD7EC" strokeWidth="1.4" />
            <rect x="322" y="170" width="56" height="24" rx="4" fill="#FFFFFF" stroke="#CBD7EC" strokeWidth="1.4" />
            {/* Counter & dining table */}
            <rect x="262" y="226" width="116" height="30" rx="4" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.4" />
            <rect x="274" y="218" width="26" height="8" rx="2" fill="#94A3B8" />
            <circle cx="344" cy="221" r="6" fill={dapurOn ? "#06B6D4" : "#CBD5E1"} />

            {showLabels && (
              <g>
                <rect x="260" y="142" width="50" height="18" rx="6" fill="#FFFFFF" fillOpacity="0.92" />
                <circle cx="270" cy="151" r="3.5" fill={dapurOn ? "#16A34A" : "#94A3B8"} />
                <text x="278" y="154" fill="#0B1F4B" fontSize="9.5" fontWeight="600" fontFamily="Inter, sans-serif">
                  Dapur
                </text>
              </g>
            )}
          </g>

          {/* ROOM 3: RUANG TAMU (Right) */}
          <g
            onClick={() => interactive && onRoomClick?.("ruang_tamu")}
            className={interactive ? "cursor-pointer" : undefined}
          >
            <rect
              x="404"
              y="134"
              width="148"
              height="142"
              rx="6"
              fill={ruangTamuOn ? "url(#warmRoom)" : "url(#offRoom)"}
              stroke={ruangTamuOn ? "#F59E0B" : "#CBD5E1"}
              strokeWidth={ruangTamuOn ? "1.6" : "1.2"}
            />
            {/* Ceiling lamp */}
            <line x1="478" y1="134" x2="478" y2="148" stroke="#64708A" strokeWidth="2" />
            <path d="M466 154H490L485 148H471L466 154Z" fill={ruangTamuOn ? "#F59E0B" : "#94A3B8"} />
            {ruangTamuOn && (
              <polygon points="466,154 490,154 536,274 420,274" fill="url(#lightCone)" />
            )}
            {/* Wall frame */}
            <rect x="448" y="172" width="60" height="28" rx="4" fill="#FFFFFF" stroke="#CBD7EC" strokeWidth="1.5" />
            {/* Sofa */}
            <rect x="424" y="228" width="96" height="28" rx="6" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.4" />
            <rect x="434" y="220" width="76" height="14" rx="4" fill={ruangTamuOn ? "#DBEAFE" : "#E2E8F0"} />
            {/* Plant pot */}
            <rect x="528" y="240" width="14" height="16" rx="3" fill="#CBD5E1" />
            <circle cx="535" cy="232" r="9" fill="#16A34A" fillOpacity="0.65" />

            {showLabels && (
              <g>
                <rect x="418" y="142" width="76" height="18" rx="6" fill="#FFFFFF" fillOpacity="0.92" />
                <circle cx="428" cy="151" r="3.5" fill={ruangTamuOn ? "#16A34A" : "#94A3B8"} />
                <text x="436" y="154" fill="#0B1F4B" fontSize="9.5" fontWeight="600" fontFamily="Inter, sans-serif">
                  Ruang Tamu
                </text>
              </g>
            )}
          </g>

          {/* Bottom status rail */}
          <rect x="190" y="314" width="260" height="4" rx="2" fill="#1D5FFF" fillOpacity="0.22" />
        </svg>
      )}
    </div>
  );
}
