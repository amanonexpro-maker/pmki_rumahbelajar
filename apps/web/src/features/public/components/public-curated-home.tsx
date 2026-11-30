import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ICON_MAP } from "@/config/icons";
import { HOURS, UNIT } from "@/config/site";
import { cn } from "@/lib/cn";
import { formatToIndonesianStandard } from "@/utils/date-formatter";
import { deduplicateHomeFeed } from "../utils/feed-deduplicator";
import type {
  PublicPortalDataDTO,
  PublicProgramItemDTO,
} from "../types/public-types";
import { RevealOnScroll } from "./reveal-on-scroll";

export interface PublicCuratedHomeProps {
  data: PublicPortalDataDTO;
}

function getProgramIconKey(id: string): string {
  if (id.includes("matematika")) return "math";
  if (id.includes("inggris") || id.includes("membaca")) return "literacy";
  return "karakter";
}

function getProgramCardTheme(tone: PublicProgramItemDTO["accentTone"]) {
  switch (tone) {
    case "info":
      return {
        surface: "bg-info-soft/45 border-info-border hover:bg-info-soft/65",
        iconWrap: "bg-surface text-info border-info-border",
        eyebrow: "text-info",
        numeral: "text-info/15 group-hover:text-info/25",
      };
    case "learning":
      return {
        surface:
          "bg-learning-soft/45 border-learning-border hover:bg-learning-soft/65",
        iconWrap: "bg-surface text-learning border-learning-border",
        eyebrow: "text-learning",
        numeral: "text-learning/15 group-hover:text-learning/25",
      };
    case "activity":
      return {
        surface:
          "bg-activity-soft/55 border-activity-border hover:bg-activity-soft/75",
        iconWrap: "bg-surface text-activity border-activity-border",
        eyebrow: "text-activity",
        numeral: "text-activity/20 group-hover:text-activity/30",
      };
    default:
      return {
        surface:
          "bg-success-soft/45 border-success-border hover:bg-success-soft/65",
        iconWrap: "bg-surface text-success border-success-border",
        eyebrow: "text-success",
        numeral: "text-success/15 group-hover:text-success/25",
      };
  }
}

function getInitials(name: string): string {
  const cleaned = name.replace(/^(Ms\.|Mr\.)\s*/, "").trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function PMKIMarkIcon({
  className = "w-6 h-6 text-primary",
  ...props
}: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="260 230 520 560"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        fill="currentColor"
        d="M 285 248 L 568 248 C 685 248, 766 324, 766 444 C 766 566, 682 642, 560 642 L 474 642 L 474 756 C 474 769, 463 780, 450 780 C 437 780, 426 769, 426 756 L 426 576 C 374 554, 344 504, 344 434 L 344 424 L 534 326 C 548 319, 564 320, 577 328 L 648 374 C 653 378, 656 384, 656 391 L 656 436 C 656 508, 608 552, 526 572 C 496 580, 476 604, 474 636 L 474 642 L 426 642 L 426 766 C 426 773, 420 779, 413 779 L 291 779 C 284 779, 278 773, 278 766 L 278 255 C 278 251, 281 248, 285 248 Z M 450 518 C 452 478, 434 452, 375 452 C 375 504, 405 536, 444 544 L 450 546 Z M 458 544 C 460 478, 496 436, 571 436 C 571 504, 530 548, 466 562 L 458 564 Z"
      />
      <circle cx="571" cy="395" r="25" fill="#f7c042" />
    </svg>
  );
}

/**
 * PublicCuratedHome — Expressive Editorial Gateway (03 §7, UI-UX §6, §14–18).
 * - Hero kaya narasi + 3-Photo Editorial Bento Mosaic + Live Community Proof Bar.
 * - Pita Filosofi & Komitmen hangat (bukan pita angka kaku).
 * - 4 Pilar Pembelajaran bertint lembut + Scroll-Triggered Stagger Reveal.
 */
export function PublicCuratedHome({ data }: PublicCuratedHomeProps) {
  const { primaryArticle, secondaryItem, hasMatchedGalleryPhotos } =
    deduplicateHomeFeed(data.newsItems, data.galleryItems);

  const primaryPhoto =
    data.galleryItems[0]?.signedReadUrl ?? "/images/gallery/griya_asih_9.jpg";
  const primaryPhotoAlt =
    data.galleryItems[0]?.title ??
    `Suasana belajar bersama di ${data.serviceUnitName}`;
  const secondaryPhoto =
    data.galleryItems[1]?.signedReadUrl ?? "/images/gallery/griya_asih_7.jpg";
  const secondaryPhotoAlt =
    data.galleryItems[1]?.title ??
    "Pendampingan literasi membaca bersama pengajar relawan";

  const previewTeachers = data.volunteerTeachers.slice(0, 6);
  const stackTeachers = data.volunteerTeachers.slice(0, 4);
  const CentangIcon = ICON_MAP.centang;

  const heroHasSplitPhrase = data.heroHeadline.includes("tumbuh bersama.");

  return (
    <div className="pb-16 sm:pb-20">
      {/* 1. EXPRESSIVE EDITORIAL SPLIT HERO + 3-CELL BENTO MOSAIC */}
      <section
        id="beranda"
        aria-labelledby="home-hero-headline"
        className="relative overflow-hidden bg-background border-b border-border-subtle py-10 sm:py-14 lg:py-20"
      >
        {/* Subtle warm morning-light paper accent (restrained editorial, zero neon) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-activity-soft/40 blur-3xl"
        />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-9 lg:gap-12 items-center">
            {/* Kolom Kiri: Narasi Kaya, Trust Chips, CTA & Live Proof */}
            <div className="lg:col-span-6 space-y-5 text-left">
              <div className="animate-editorial-in inline-flex flex-wrap items-center gap-2 rounded-pill bg-primary-soft border border-primary/15 px-3.5 py-1 text-xs font-semibold text-primary">
                <span>
                  {data.activeAcademicYearName
                    ? `Tahun Ajaran ${data.activeAcademicYearName}`
                    : data.serviceUnitName}
                </span>
                <span aria-hidden="true" className="opacity-40">
                  •
                </span>
                <span>
                  {data.scheduleDay}, {data.scheduleHours}
                </span>
              </div>

              <h1
                id="home-hero-headline"
                className="animate-editorial-in animate-delay-60 font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold text-foreground leading-[1.06] tracking-tight"
              >
                {heroHasSplitPhrase ? (
                  <>
                    Ayo belajar dan{" "}
                    <span className="italic text-primary">tumbuh bersama.</span>
                  </>
                ) : (
                  data.heroHeadline
                )}
              </h1>

              <div className="animate-editorial-in animate-delay-120 space-y-3">
                <p className="text-lg sm:text-xl font-semibold text-foreground/90 leading-snug">
                  {data.heroSubheadline}
                </p>
                <p className="text-sm sm:text-base text-secondary-foreground leading-relaxed max-w-xl">
                  Ruang bimbingan belajar komunitas{" "}
                  <strong className="font-semibold text-foreground">
                    100% bebas biaya
                  </strong>{" "}
                  di {UNIT.location} yang mendampingi anak-anak melalui{" "}
                  <span className="font-medium text-foreground">
                    Matematika Ceria, Bahasa Inggris Praktis, Literasi Membaca 1
                    Jam, dan Pendidikan Karakter
                  </span>{" "}
                  dengan pendekatan <em>Happy Learning</em>.
                </p>
              </div>

              {/* 3 Sorotan Praktis */}
              <div className="animate-editorial-in animate-delay-120 flex flex-wrap items-center gap-2 text-xs text-secondary-foreground">
                {[
                  "100% bebas biaya",
                  "Ramah anak & inklusif",
                  "Lokasi RAAL Griya Asih",
                ].map((label) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1.5 rounded-pill bg-surface border border-border px-3 py-1 font-medium text-foreground"
                  >
                    {CentangIcon && (
                      <CentangIcon
                        aria-hidden="true"
                        className="w-3.5 h-3.5 text-primary shrink-0"
                      />
                    )}
                    <span>{label}</span>
                  </span>
                ))}
              </div>

              {/* Aksi Utama */}
              <div className="animate-editorial-in animate-delay-180 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <Link
                  href="/kontak?tab=siswa"
                  className="inline-flex min-h-12 items-center justify-center rounded-control bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary-hover active:scale-[0.985] transition-all duration-150 focus-ring"
                >
                  Daftarkan peserta didik
                </Link>
                <Link
                  href="/program"
                  className="group inline-flex min-h-12 items-center justify-center gap-1.5 rounded-control bg-surface border border-border px-6 py-3 text-sm font-semibold text-foreground hover:bg-surface-subtle hover:border-border-strong transition-colors duration-150 focus-ring"
                >
                  <span>Lihat kelas &amp; jadwal</span>
                  <span
                    aria-hidden="true"
                    className="transition-transform duration-150 group-hover:translate-x-1"
                  >
                    →
                  </span>
                </Link>
              </div>

              {/* Live Community Trust Bar (100% Live dari Workspace, hangat & kontekstual) */}
              <div className="animate-editorial-in animate-delay-180 pt-3 border-t border-border-subtle flex items-center gap-3.5">
                {stackTeachers.length > 0 && (
                  <div className="flex -space-x-2 shrink-0" aria-hidden="true">
                    {stackTeachers.map((teacher) =>
                      teacher.avatarUrl ? (
                        <img
                          key={teacher.name}
                          src={teacher.avatarUrl}
                          alt=""
                          className="w-9 h-9 rounded-full object-cover ring-2 ring-background transition-transform duration-150 hover:-translate-y-0.5"
                        />
                      ) : (
                        <span
                          key={teacher.name}
                          className="w-9 h-9 rounded-full bg-primary-soft text-primary text-[11px] font-bold flex items-center justify-center ring-2 ring-background select-none transition-transform duration-150 hover:-translate-y-0.5"
                        >
                          {getInitials(teacher.name)}
                        </span>
                      )
                    )}
                  </div>
                )}
                <p className="text-xs sm:text-sm text-secondary-foreground leading-snug">
                  Didampingi{" "}
                  <strong className="font-semibold text-foreground tabular-nums">
                    {data.metrics.volunteerTeachersValue} pengajar relawan
                  </strong>{" "}
                  •{" "}
                  <strong className="font-semibold text-foreground tabular-nums">
                    {data.metrics.registeredStudentsValue} peserta didik aktif
                  </strong>
                  {data.metrics.activeClassesCount > 0 && (
                    <>
                      {" "}
                      •{" "}
                      <strong className="font-semibold text-foreground">
                        {data.metrics.activeClassesCount} kelas (
                        {data.metrics.educationLevelsValue})
                      </strong>
                    </>
                  )}
                </p>
              </div>
            </div>

            {/* Kolom Kanan: 3-Cell Asymmetric Editorial Bento Mosaic */}
            <div className="lg:col-span-6">
              <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 sm:gap-3.5">
                {/* Foto Utama Besar (Kiri pada desktop, penuh di mobile) */}
                <div className="animate-mosaic-in col-span-2 sm:col-span-7 sm:row-span-2 group relative overflow-hidden rounded-hero border border-border bg-surface-subtle aspect-[16/10] sm:aspect-auto sm:min-h-[360px]">
                  <Image
                    src={primaryPhoto}
                    alt={primaryPhotoAlt}
                    fill
                    priority
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 60vw, 340px"
                    unoptimized={primaryPhoto.includes(
                      "/storage/v1/object/sign/"
                    )}
                    className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.035]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent p-4 pt-10 text-left">
                    <p className="text-xs font-medium text-white/95 line-clamp-2 leading-snug">
                      {primaryPhotoAlt}
                    </p>
                  </div>
                </div>

                {/* Foto Pendamping Kanan Atas */}
                <div className="animate-mosaic-in animate-delay-120 col-span-1 sm:col-span-5 group relative overflow-hidden rounded-card border border-border bg-surface-subtle aspect-[4/3] sm:min-h-[172px]">
                  <Image
                    src={secondaryPhoto}
                    alt={secondaryPhotoAlt}
                    fill
                    sizes="(max-width: 640px) 50vw, 240px"
                    unoptimized={secondaryPhoto.includes(
                      "/storage/v1/object/sign/"
                    )}
                    className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.035]"
                  />
                </div>

                {/* Kartu Motto Editorial Kanan Bawah (Warm Sunlight Accent) */}
                <div className="animate-mosaic-in animate-delay-180 col-span-1 sm:col-span-5 rounded-card border border-activity-border bg-activity-soft p-4 sm:p-5 flex flex-col justify-between gap-3 text-left">
                  <div className="flex items-center justify-between gap-2">
                    <PMKIMarkIcon className="w-6 h-6 text-primary shrink-0" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-activity-foreground/80">
                      Semangat Kami
                    </span>
                  </div>
                  <div className="space-y-1">
                    <p className="font-display text-lg sm:text-xl font-bold text-foreground leading-tight">
                      {data.sloganEnglish}
                    </p>
                    <p className="text-xs text-secondary-foreground leading-snug">
                      {data.sloganIndonesian} • {HOURS.day} {HOURS.window}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PITA FILOSOFI & KOMITMEN HANGAT (Forest Editorial Story Band) */}
      <section
        id="siapa-kami"
        aria-labelledby="siapa-kami-heading"
        className="bg-primary text-primary-foreground scroll-mt-20"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <RevealOnScroll>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7 space-y-4 text-left">
                <p className="text-xs font-semibold uppercase tracking-widest text-primary-foreground/75">
                  Siapa Kami • {data.serviceUnitName}
                </p>
                <blockquote
                  id="siapa-kami-heading"
                  className="font-display italic text-2xl sm:text-3xl font-semibold leading-snug text-primary-foreground"
                >
                  {data.philosophyQuote}
                </blockquote>
                <p className="text-sm sm:text-base text-primary-foreground/85 leading-relaxed max-w-2xl">
                  {data.missionHeadline} Kami hadir untuk mewujudkan generasi
                  unggul dengan kasih dan karakter luhur di wilayah{" "}
                  {data.subDistrictsLabel} dan sekitarnya.
                </p>
              </div>

              <div className="lg:col-span-5 grid grid-cols-1 gap-3 text-left">
                {[
                  {
                    title: "Terbuka bagi semua anak",
                    desc: "Tanpa pungutan biaya dan terbuka lintas latar belakang keluarga.",
                  },
                  {
                    title: "Pendekatan Happy Learning",
                    desc: "Suasana belajar ceria, tenang, dan membangun rasa percaya diri anak.",
                  },
                  {
                    title: "Privasi & martabat anak terjaga",
                    desc: "Dokumentasi publik hanya terbit setelah izin orang tua dan tinjauan pengurus.",
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-card bg-primary-foreground/10 border border-primary-foreground/15 px-4 py-3.5 space-y-0.5"
                  >
                    <p className="text-sm font-semibold text-primary-foreground flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-accent-400 shrink-0"
                      />
                      <span>{item.title}</span>
                    </p>
                    <p className="text-xs text-primary-foreground/80 pl-3.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* 3. EMPAT PILAR PEMBELAJARAN (Tinted Editorial Grid 2x2 + Stagger Reveal) */}
      <section
        aria-labelledby="intip-program-heading"
        className="bg-surface py-14 sm:py-18 border-b border-border-subtle"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <RevealOnScroll>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <p className="type-eyebrow text-primary uppercase tracking-wider">
                  Program &amp; Kurikulum
                </p>
                <h2
                  id="intip-program-heading"
                  className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground tracking-tight"
                >
                  Empat pilar pembelajaran ramah anak
                </h2>
                <p className="text-sm text-secondary-foreground">
                  Memadukan penguatan akademik, kelancaran membaca, dan
                  pembentukan budi pekerti di setiap sesi hari Sabtu.
                </p>
              </div>
              <Link
                href="/program"
                className="group inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline shrink-0 focus-ring rounded-control"
              >
                <span>Lihat kelas &amp; jadwal lengkap</span>
                <span
                  aria-hidden="true"
                  className="transition-transform duration-150 group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {data.programs.map((program, idx) => {
              const iconKey = getProgramIconKey(program.id);
              const ProgramIcon = ICON_MAP[iconKey] ?? ICON_MAP.program;
              const theme = getProgramCardTheme(program.accentTone);

              return (
                <RevealOnScroll key={program.id} delayMs={idx * 45}>
                  <Link
                    href="/program#kurikulum"
                    className={cn(
                      "group relative h-full overflow-hidden rounded-card border p-5 sm:p-6 flex flex-col justify-between gap-5 transition-all duration-200 hover:-translate-y-0.5 focus-ring",
                      theme.surface
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "pointer-events-none absolute right-5 top-3 font-display text-5xl sm:text-6xl font-bold leading-none select-none transition-colors duration-200",
                        theme.numeral
                      )}
                    >
                      {program.number}
                    </span>

                    <div className="relative space-y-3.5 pr-12">
                      <div
                        className={cn(
                          "w-11 h-11 rounded-control border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105",
                          theme.iconWrap
                        )}
                      >
                        {ProgramIcon && (
                          <ProgramIcon
                            aria-hidden="true"
                            className="w-5 h-5 shrink-0"
                          />
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <p
                          className={cn(
                            "text-[11px] font-semibold uppercase tracking-wider",
                            theme.eyebrow
                          )}
                        >
                          Pilar {program.number}
                          {program.badgeText ? ` • ${program.badgeText}` : ""}
                        </p>
                        <h3 className="font-display text-lg sm:text-xl font-bold text-foreground group-hover:text-primary transition-colors">
                          {program.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-secondary-foreground leading-relaxed">
                          {program.description}
                        </p>
                      </div>
                    </div>

                    <div className="relative flex items-center justify-between pt-3 border-t border-border/60 text-xs">
                      <span className="text-secondary-foreground font-medium truncate pr-2">
                        {program.targetNote}
                      </span>
                      <span className="font-semibold text-primary shrink-0 inline-flex items-center gap-1">
                        <span>Selengkapnya</span>
                        <span
                          aria-hidden="true"
                          className="transition-transform duration-150 group-hover:translate-x-1"
                        >
                          →
                        </span>
                      </span>
                    </div>
                  </Link>
                </RevealOnScroll>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. SOROTAN KABAR & DOKUMENTASI (Magazine Showcase) */}
      <section
        aria-labelledby="sorotan-kabar-heading"
        className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18 space-y-6 text-left"
      >
        <RevealOnScroll>
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="type-eyebrow text-primary uppercase tracking-wider">
                Warta &amp; Dokumentasi
              </p>
              <h2
                id="sorotan-kabar-heading"
                className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground tracking-tight"
              >
                Kabar terbaru dari Griya Asih
              </h2>
            </div>
            <Link
              href="/kabar"
              className="group text-sm font-semibold text-primary hover:underline inline-flex items-center gap-1 shrink-0 focus-ring rounded-control"
            >
              <span>Semua kabar</span>
              <span
                aria-hidden="true"
                className="transition-transform duration-150 group-hover:translate-x-1"
              >
                →
              </span>
            </Link>
          </div>
        </RevealOnScroll>

        {primaryArticle || secondaryItem ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {primaryArticle ? (
              <RevealOnScroll
                className={secondaryItem ? "md:col-span-7" : "md:col-span-12"}
              >
                <Link
                  href={`/kabar/${primaryArticle.slug}`}
                  className="group flex flex-col overflow-hidden rounded-card bg-surface border border-border hover:border-primary/40 hover:-translate-y-0.5 transition-all duration-200 h-full focus-ring"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-subtle">
                    <Image
                      src={primaryArticle.coverSignedUrl}
                      alt={primaryArticle.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 640px"
                      unoptimized={primaryArticle.coverSignedUrl.includes(
                        "/storage/v1/object/sign/"
                      )}
                      className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.035]"
                    />
                  </div>
                  <div className="flex flex-col justify-between flex-1 p-5 sm:p-6 gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-semibold text-primary uppercase tracking-wider">
                          {primaryArticle.categoryLabel}
                        </span>
                        {hasMatchedGalleryPhotos && (
                          <span className="rounded-pill px-2 py-0.5 text-[10px] font-medium bg-primary-soft text-primary">
                            +Galeri foto
                          </span>
                        )}
                      </div>
                      <h3 className="font-display font-bold text-xl sm:text-2xl text-foreground leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                        {primaryArticle.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-secondary-foreground line-clamp-2 leading-relaxed">
                        {primaryArticle.excerpt}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-border-subtle text-xs">
                      <span className="text-muted-foreground">
                        {formatToIndonesianStandard(
                          primaryArticle.publishedDateFormatted
                        )}
                      </span>
                      <span className="font-semibold text-primary inline-flex items-center gap-1">
                        <span>Baca warta</span>
                        <span
                          aria-hidden="true"
                          className="transition-transform duration-150 group-hover:translate-x-1"
                        >
                          →
                        </span>
                      </span>
                    </div>
                  </div>
                </Link>
              </RevealOnScroll>
            ) : null}

            {secondaryItem ? (
              <RevealOnScroll
                delayMs={75}
                className={primaryArticle ? "md:col-span-5" : "md:col-span-12"}
              >
                {secondaryItem.type === "gallery" ? (
                  <Link
                    href={
                      secondaryItem.item.slug
                        ? `/kabar/${secondaryItem.item.slug}`
                        : "/kabar?tab=galeri"
                    }
                    className="group flex flex-col justify-between overflow-hidden rounded-card bg-surface border border-border hover:border-primary/40 hover:-translate-y-0.5 transition-all duration-200 h-full focus-ring"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-subtle">
                      <Image
                        src={secondaryItem.item.signedReadUrl}
                        alt={secondaryItem.item.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 440px"
                        unoptimized={secondaryItem.item.signedReadUrl.includes(
                          "/storage/v1/object/sign/"
                        )}
                        className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.035]"
                      />
                    </div>
                    <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                      <div className="space-y-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-activity">
                          Dokumentasi kegiatan
                        </p>
                        <h3 className="font-display font-bold text-lg text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                          {secondaryItem.item.title}
                        </h3>
                      </div>
                      <p className="text-xs text-muted-foreground pt-2 border-t border-border-subtle">
                        {secondaryItem.item.categoryLabel} •{" "}
                        {formatToIndonesianStandard(
                          secondaryItem.item.capturedDate
                        )}
                      </p>
                    </div>
                  </Link>
                ) : (
                  <Link
                    href={`/kabar/${secondaryItem.item.slug}`}
                    className="group flex flex-col justify-between overflow-hidden rounded-card bg-surface border border-border hover:border-primary/40 hover:-translate-y-0.5 transition-all duration-200 h-full focus-ring"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-subtle">
                      <Image
                        src={secondaryItem.item.coverSignedUrl}
                        alt={secondaryItem.item.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 440px"
                        unoptimized={secondaryItem.item.coverSignedUrl.includes(
                          "/storage/v1/object/sign/"
                        )}
                        className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.035]"
                      />
                    </div>
                    <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                      <div className="space-y-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                          {secondaryItem.item.categoryLabel}
                        </p>
                        <h3 className="font-display font-bold text-lg text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                          {secondaryItem.item.title}
                        </h3>
                      </div>
                      <p className="text-xs text-muted-foreground pt-2 border-t border-border-subtle">
                        {formatToIndonesianStandard(
                          secondaryItem.item.publishedDateFormatted
                        )}
                      </p>
                    </div>
                  </Link>
                )}
              </RevealOnScroll>
            ) : null}
          </div>
        ) : (
          <div className="p-8 rounded-card bg-surface border border-border-subtle text-center space-y-2">
            <p className="text-sm font-semibold text-foreground">
              Kabar dan dokumentasi terbaru segera hadir.
            </p>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Pengurus hanya menerbitkan dokumentasi kegiatan yang telah
              mendapatkan persetujuan foto dan peninjauan privasi.
            </p>
          </div>
        )}
      </section>

      {/* 5. KENALI TIM PENGAJAR RELAWAN (Live Teaser Strip) */}
      {previewTeachers.length > 0 && (
        <section
          aria-labelledby="tim-pengajar-heading"
          className="bg-surface-subtle border-y border-border-subtle py-14 sm:py-16"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <RevealOnScroll>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="space-y-1">
                  <p className="type-eyebrow text-primary uppercase tracking-wider">
                    Tim Pengajar Relawan
                  </p>
                  <h2
                    id="tim-pengajar-heading"
                    className="font-display text-2xl sm:text-3xl font-bold text-foreground tracking-tight"
                  >
                    Didampingi dengan kasih dan ketulusan
                  </h2>
                </div>
                <Link
                  href="/program#relawan"
                  className="group inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline shrink-0 focus-ring rounded-control"
                >
                  <span>
                    Lihat semua {data.volunteerTeachers.length} pengajar
                  </span>
                  <span
                    aria-hidden="true"
                    className="transition-transform duration-150 group-hover:translate-x-1"
                  >
                    →
                  </span>
                </Link>
              </div>
            </RevealOnScroll>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
              {previewTeachers.map((teacher, idx) => (
                <RevealOnScroll key={teacher.name} delayMs={idx * 40}>
                  <Link
                    href="/program#relawan"
                    className="group h-full flex flex-col items-center text-center p-4 rounded-card bg-surface border border-border hover:border-primary/40 hover:-translate-y-0.5 transition-all duration-200 space-y-2.5 focus-ring"
                  >
                    {teacher.avatarUrl ? (
                      <img
                        src={teacher.avatarUrl}
                        alt={teacher.name}
                        className="w-14 h-14 rounded-full object-cover border-2 border-surface shrink-0 transition-transform duration-200 group-hover:scale-105"
                      />
                    ) : (
                      <div
                        className="w-14 h-14 rounded-full bg-primary-soft text-primary font-bold text-sm flex items-center justify-center shrink-0 select-none transition-transform duration-200 group-hover:scale-105"
                        aria-hidden="true"
                      >
                        {getInitials(teacher.name)}
                      </div>
                    )}
                    <div className="w-full space-y-0.5">
                      <p className="font-semibold text-xs text-foreground truncate group-hover:text-primary transition-colors">
                        {teacher.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground line-clamp-2 leading-tight">
                        {teacher.focusRole}
                      </p>
                    </div>
                  </Link>
                </RevealOnScroll>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. AJAKAN BERGABUNG (Warm Feature Card) */}
      <section
        aria-labelledby="cta-heading"
        className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-16"
      >
        <RevealOnScroll>
          <div className="rounded-feature bg-primary text-primary-foreground px-6 py-10 sm:px-12 sm:py-14 text-center space-y-5">
            <div className="space-y-2.5 max-w-2xl mx-auto">
              <p className="text-xs font-semibold uppercase tracking-widest text-primary-foreground/75">
                {data.sloganEnglish} — {data.sloganIndonesian}
              </p>
              <h2
                id="cta-heading"
                className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-tight"
              >
                {data.ctaHeadline}
              </h2>
              <p className="text-sm sm:text-base text-primary-foreground/85 leading-relaxed">
                Pendaftaran peserta didik baru terbuka bagi jenjang{" "}
                {data.metrics.educationLevelsValue} tanpa pungutan biaya. Anda
                juga dapat bergabung melayani sebagai pengajar relawan.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2 max-w-md mx-auto">
              <Link
                href="/kontak?tab=siswa"
                className="flex-1 min-h-12 inline-flex items-center justify-center px-6 py-3 rounded-control bg-surface text-foreground hover:bg-surface-subtle font-semibold text-sm transition-colors duration-150 focus-ring"
              >
                Daftarkan peserta didik
              </Link>
              <Link
                href="/kontak"
                className="inline-flex min-h-12 items-center justify-center px-5 py-3 rounded-control border border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 font-semibold text-sm transition-colors duration-150 focus-ring"
              >
                Hubungi pengurus
              </Link>
            </div>
          </div>
        </RevealOnScroll>
      </section>
    </div>
  );
}
