"use client";

import * as React from "react";
import Image from "next/image";
import { cn } from "@/lib/cn";
import type { HeroShowcaseSlide } from "../constants/portal-content";

export interface HeroStoryShowcaseProps {
  slides: readonly HeroShowcaseSlide[];
  registeredStudentsValue: string;
  volunteerTeachersValue: string;
  activeClassesCount: number;
  educationLevelsValue: string;
  scheduleDay: string;
  scheduleHours: string;
}

/**
 * HeroStoryShowcase — Wide Magazine Cover Frame dengan 4-Chapter Story Switcher
 * dan 4-Kolom Structured Fact Bar terintegrasi di kaki bingkai.
 */
export function HeroStoryShowcase({
  slides,
  registeredStudentsValue,
  volunteerTeachersValue,
  activeClassesCount,
  educationLevelsValue,
  scheduleDay,
  scheduleHours,
}: HeroStoryShowcaseProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [userInteracted, setUserInteracted] = React.useState(false);

  React.useEffect(() => {
    if (
      paused ||
      userInteracted ||
      slides.length <= 1 ||
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6500);

    return () => window.clearInterval(timer);
  }, [paused, userInteracted, slides.length]);

  const activeSlide = slides[activeIndex] ?? slides[0];
  if (!activeSlide) return null;

  const cleanDay = scheduleDay.replace(/^Setiap hari\s+/i, "Sabtu" === scheduleDay ? "" : "Setiap ");

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="animate-mosaic-in animate-delay-120 overflow-hidden rounded-hero border border-border bg-surface shadow-sm"
    >
      {/* 1. Panggung Foto Sinematik Lebar */}
      <div className="relative aspect-[4/3] sm:aspect-[16/9] lg:aspect-[2/1] w-full overflow-hidden bg-brand-950">
        {slides.map((slide, idx) => {
          const isCurrent = idx === activeIndex;
          return (
            <div
              key={slide.id}
              aria-hidden={!isCurrent}
              className={cn(
                "absolute inset-0 transition-all duration-500 ease-out",
                isCurrent
                  ? "opacity-100 scale-100 z-10"
                  : "opacity-0 scale-[1.02] z-0 pointer-events-none"
              )}
            >
              <Image
                src={slide.imageUrl}
                alt={slide.caption}
                fill
                priority={idx === 0}
                sizes="(max-width: 640px) 100vw, (max-width: 1200px) 92vw, 1120px"
                unoptimized={slide.imageUrl.includes("/storage/v1/object/sign/")}
                className={cn("object-cover", slide.objectPositionClass)}
              />
            </div>
          );
        })}

        {/* Scrim Editorial Halus di Bagian Bawah Foto */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-3/5 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
        />

        {/* Caption Cerita di Atas Foto */}
        <div className="absolute inset-x-0 bottom-0 z-30 p-4 sm:p-6 lg:p-8 flex flex-col justify-end text-left">
          <div className="max-w-3xl space-y-1.5">
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-white/85">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-accent-400 shrink-0"
              />
              <span>
                0{activeIndex + 1} / 0{slides.length} • {activeSlide.chapter}
              </span>
            </p>
            <p className="font-display text-base sm:text-xl lg:text-2xl font-medium text-white leading-snug">
              {activeSlide.caption}
            </p>
          </div>
        </div>
      </div>

      {/* 2. Interactive 4-Chapter Story Switcher */}
      <div
        role="tablist"
        aria-label="Pilih sorotan cerita foto Griya Asih"
        className="grid grid-cols-2 lg:grid-cols-4 border-t border-border-subtle bg-surface"
      >
        {slides.map((slide, idx) => {
          const isCurrent = idx === activeIndex;
          return (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              onClick={() => {
                setActiveIndex(idx);
                setUserInteracted(true);
              }}
              className={cn(
                "relative flex items-center gap-2.5 px-4 py-3 text-left transition-colors duration-150 cursor-pointer focus-ring min-h-12 border-b lg:border-b-0 border-r border-border-subtle [&:nth-child(2n)]:border-r-0 lg:[&:nth-child(2n)]:border-r lg:last:border-r-0",
                isCurrent
                  ? "bg-primary-soft/45 text-foreground"
                  : "bg-surface text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
              )}
            >
              {isCurrent && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-0.5 bg-primary"
                />
              )}
              <span
                className={cn(
                  "font-mono text-[11px] font-bold shrink-0",
                  isCurrent ? "text-primary" : "text-muted-foreground/70"
                )}
              >
                0{idx + 1}
              </span>
              <span
                className={cn(
                  "text-xs sm:text-sm truncate",
                  isCurrent ? "font-semibold text-foreground" : "font-medium"
                )}
              >
                {slide.tabLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* 3. 4-Kolom Structured Fact Bar (2x2 di Mobile, 4 Kolom Sejajar di Desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-primary text-primary-foreground text-left">
        <div className="px-4 sm:px-5 py-3.5 space-y-0.5 border-b lg:border-b-0 border-r border-primary-foreground/15">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-primary-foreground/70">
            Jadwal belajar
          </p>
          <p className="text-xs sm:text-sm font-semibold text-white leading-snug">
            {cleanDay}, {scheduleHours}
          </p>
        </div>

        <div className="px-4 sm:px-5 py-3.5 space-y-0.5 border-b lg:border-b-0 lg:border-r border-primary-foreground/15">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-primary-foreground/70">
            Biaya pendidikan
          </p>
          <p className="text-xs sm:text-sm font-semibold text-white leading-snug">
            100% bebas biaya
          </p>
        </div>

        <div className="px-4 sm:px-5 py-3.5 space-y-0.5 border-r border-primary-foreground/15">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-primary-foreground/70">
            Komunitas aktif
          </p>
          <p className="text-xs sm:text-sm font-semibold text-white leading-snug tabular-nums">
            {volunteerTeachersValue} pengajar • {registeredStudentsValue} peserta didik
          </p>
        </div>

        <div className="px-4 sm:px-5 py-3.5 space-y-0.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-primary-foreground/70">
            Kelas dibuka
          </p>
          <p className="text-xs sm:text-sm font-semibold text-white leading-snug">
            {activeClassesCount > 0
              ? `${activeClassesCount} kelas (${educationLevelsValue})`
              : `Jenjang ${educationLevelsValue}`}
          </p>
        </div>
      </div>
    </div>
  );
}
