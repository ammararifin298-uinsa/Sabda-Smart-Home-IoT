"use client";

import { useRef, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import type { Swiper as SwiperInstance } from "swiper";
import "swiper/css";
import { Cpu, Lightbulb, Mic, Monitor } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";

interface GallerySlide {
  title: string;
  caption: string;
  tag: string;
  image?: string;
  icon: "house" | "voice" | "node" | "dashboard";
}

const SLIDES: GallerySlide[] = [
  {
    title: "Miniatur Rumah 3 Ruangan",
    caption:
      "Prototipe fisik 3 ruangan (Kamar, Dapur, Ruang Tamu) dengan 3 titik lampu LED yang sinkron dengan dashboard.",
    tag: "Prototipe Fisik",
    image: "/images/house-miniature.jpg",
    icon: "house",
  },
  {
    title: "Unit Suara ESP32-S3 SABDA",
    caption:
      "Asisten suara dengan mikrofon, speaker, layar OLED, dan firmware Xiaozhi bawaan untuk perintah suara.",
    tag: "Voice Assistant",
    image: "/images/sabda-device.jpg",
    icon: "voice",
  },
  {
    title: "Node IoT ESP32 V1 dan DHT22",
    caption:
      "Mikrokontroler pengendali 3 jalur lampu LED melalui GPIO dan pembacaan suhu serta kelembapan ruangan tiap 5 detik.",
    tag: "IoT Node",
    image: "/images/device-esp32-v1.jpg",
    icon: "node",
  },
  {
    title: "Antarmuka Dashboard Pameran",
    caption:
      "Tampilan monitoring ringan, responsif, dan terintegrasi untuk demonstrasi langsung di pameran teknologi.",
    tag: "Web Dashboard",
    image: "/images/gallery-dashboard.jpg",
    icon: "dashboard",
  },
];

const LOOP_SLIDES = [...SLIDES, ...SLIDES];

export function GallerySlider() {
  const swiperRef = useRef<SwiperInstance | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <div className="sabda-gallery-swiper w-full overflow-hidden">
      <Swiper
        modules={[Autoplay]}
        onSwiper={(s) => {
          swiperRef.current = s;
        }}
        onRealIndexChange={(s) => setActiveIndex(s.realIndex % SLIDES.length)}
        spaceBetween={20}
        slidesPerView={1}
        breakpoints={{
          640: { slidesPerView: 2 },
          1024: { slidesPerView: 3 },
        }}
        loop
        speed={600}
        grabCursor
        autoplay={{
          delay: 3800,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        }}
        className="py-1"
      >
        {LOOP_SLIDES.map((item, idx) => (
          <SwiperSlide key={`${item.title}-${idx}`} className="h-auto">
            <article className="sabda-card-interactive flex h-full flex-col overflow-hidden">
              <div className="relative flex h-44 items-center justify-center overflow-hidden border-b border-[#E4EBF7] bg-gradient-to-br from-[#F5F9FF] to-[#E8F1FF]">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.title}
                    className={
                      item.icon === "voice"
                        ? "h-full w-full bg-white object-contain p-2"
                        : "h-full w-full object-cover"
                    }
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2.5 p-4 text-center">
                    <div className="flex size-12 items-center justify-center rounded-2xl border border-[#DCE6F7] bg-white text-[#1D5FFF] shadow-xs">
                      {item.icon === "node" && <Cpu className="size-6 text-[#06B6D4]" />}
                      {item.icon === "dashboard" && <Monitor className="size-6 text-[#1D5FFF]" />}
                      {item.icon === "house" && <Lightbulb className="size-6 text-[#D97706]" />}
                      {item.icon === "voice" && <Mic className="size-6 text-[#7C5CFF]" />}
                    </div>
                    <span className="text-xs font-medium text-[#64708A]">
                      Slot foto pameran ({item.tag})
                    </span>
                  </div>
                )}
                <div className="absolute left-3 top-3">
                  <StatusBadge variant="neutral" className="bg-white/95 text-[11px]">
                    {item.tag}
                  </StatusBadge>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-heading text-base font-bold text-[#0B1F4B]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64708A]">
                  {item.caption}
                </p>
              </div>
            </article>
          </SwiperSlide>
        ))}
      </Swiper>

      {/* Clean 4-dot pagination positioned cleanly below cards (zero overlap) */}
      <div className="mt-5 flex items-center justify-center gap-2">
        {SLIDES.map((slide, idx) => {
          const active = activeIndex === idx;
          return (
            <button
              key={slide.title}
              type="button"
              aria-label={`Lihat slide ${slide.title}`}
              onClick={() => swiperRef.current?.slideToLoop(idx)}
              className={`h-2 rounded-full transition-all ${
                active
                  ? "w-6 bg-[#1545AB]"
                  : "w-2 bg-[#CBD7EC] hover:bg-[#93B4E8]"
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}
