import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ICON_MAP } from "@/config/icons";
import { UNIT } from "@/config/site";
import { cn } from "@/lib/cn";
import { formatToIndonesianStandard } from "@/utils/date-formatter";
import { HERO_SHOWCASE_SLIDES } from "../constants/portal-content";
import type {
  PublicActiveClassDTO,
  PublicPortalDataDTO,
  PublicProgramItemDTO,
} from "../types/public-types";
import { deduplicateHomeFeed } from "../utils/feed-deduplicator";
import { HeroStoryShowcase } from "./hero-story-showcase";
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

function getAvailabilityBadgeClass(
  status: PublicActiveClassDTO["availabilityStatus"]
) {
  if (status === "FULL") {
    return "bg-danger-soft text-danger border-danger-border";
  }
  if (status === "LIMITED") {
    return "bg-warning-soft text-warning-foreground border-warning-border";
  }
  return "bg-success-soft text-success border-success-border";
}

/**
 * Ensures legacy static seed filenames with lens vignette/flyer/sticker artifacts
 * map cleanly to curated photography on the homepage showcase, while preserving
 * all genuine Supabase Storage uploads untouched.
 */
function resolveCuratedShowcaseUrl(url: string, fallback: string): string {
  if (!url) return fallback;
  if (url.includes("/storage/v1/object/sign/")) {
    if (url.includes("griya_asih_4.jpg")) return "/images/gallery/griya_asih_6.jpg";
    if (url.includes("griya_asih_7.jpg") || url.includes("griya_asih_14.jpg")) {
      return "/images/gallery/griya_asih_5.jpg";
    }
    if (
      url.includes("griya_asih_8.jpg") ||
      url.includes("griya_asih_9.jpg") ||
      url.includes("griya_asih_11.jpg")
    ) {
      return "/images/gallery/griya_asih_12.jpg";
    }
    return url;
  }
  if (
    url.endsWith("griya_asih_4.jpg") ||
    url.endsWith("griya_asih_8.jpg") ||
    url.endsWith("griya_asih_9.jpg") ||
    url.endsWith("griya_asih_11.jpg")
  ) {
    return fallback;
  }
  if (url.endsWith("griya_asih_7.jpg") || url.endsWith("griya_asih_14.jpg")) {
    return "/images/gallery/griya_asih_5.jpg";
  }
  return url;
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
 * PublicCuratedHome — 5-Chapter Magazine Cover Editorial Gateway (Opsi A).
 * 1. Magazine Cover Hero + 4-Chapter Interactive Story Showcase + Live Fact Ribbon
 * 2. Cerita & Dampak Nyata Sejak 2025 + Kartu Komitmen Hangat
 * 3. Empat Pilar Pembelajaran Live + Sekilas Kelas yang Sedang Dibuka
 * 4. Sorotan Kabar & Dokumentasi Terkurasi
 * 5. Tim Pengajar Relawan Live + Ajakan Bergabung
 */
export function PublicCuratedHome({ data }: PublicCuratedHomeProps) {
  const { primaryArticle, secondaryItem, hasMatchedGalleryPhotos } =
    deduplicateHomeFeed(data.newsItems, data.galleryItems);

  const previewTeachers = data.volunteerTeachers.slice(0, 6);
  const heroHasSplitPhrase = data.heroHeadline.includes("tumbuh bersama.");

  const primaryCoverUrl = primaryArticle
    ? resolveCuratedShowcaseUrl(
        primaryArticle.coverSignedUrl,
        "/images/gallery/griya_asih_6.jpg"
      )
    : "";
  const secondaryCoverUrl = secondaryItem
    ? resolveCuratedShowcaseUrl(
        secondaryItem.type === "gallery"
          ? secondaryItem.item.signedReadUrl
          : secondaryItem.item.coverSignedUrl,
        "/images/gallery/griya_asih_12.jpg"
      )
    : "";

  return (
    <div className="pb-16 sm:pb-20">
      {/* BAB 1: MAGAZINE COVER HERO */}
      <section
        id="beranda"
        aria-labelledby="home-hero-headline"
        className="relative overflow-hidden bg-background border-b border-border-subtle pt-8 sm:pt-12 lg:pt-14 pb-12 sm:pb-16"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 h-72 w-[42rem] rounded-full bg-activity-soft/35 blur-3xl"
        />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          {/* Editorial Header — Hangat, Menggugah, Tanpa CTA Agresif */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-end text-left">
            <div className="lg:col-span-6 space-y-3.5">
              <p className="animate-editorial-in inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-accent-500 shrink-0"
                />
                <span>
                  Rumah Belajar Komunitas • {UNIT.location}
                  {data.activeAcademicYearName
                    ? ` • TA ${data.activeAcademicYearName}`
                    : ""}
                </span>
              </p>

              <h1
                id="home-hero-headline"
                className="animate-editorial-in animate-delay-60 font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold text-foreground leading-[1.05] tracking-tight"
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

              <p className="animate-editorial-in animate-delay-120 text-xs sm:text-sm text-muted-foreground leading-relaxed pt-1">
                Melayani sejak Juli 2025 • Terbuka untuk jenjang{" "}
                {data.metrics.educationLevelsValue} • RAAL Griya Asih Lawang
              </p>
            </div>

            <div className="lg:col-span-6 space-y-3.5 lg:pb-0.5">
              <p className="animate-editorial-in animate-delay-120 font-display text-lg sm:text-xl font-semibold text-foreground leading-snug">
                {data.heroSubheadline}
              </p>

              <p className="animate-editorial-in animate-delay-120 text-sm sm:text-base text-secondary-foreground leading-relaxed">
                Di sini, setiap anak disambut dengan sabar—tanpa memandang latar
                belakang keluarga, tanpa rasa takut salah, dan{" "}
                <strong className="font-semibold text-foreground">
                  100% bebas biaya
                </strong>
                . Bersama para pengajar relawan yang melayani dengan hati, kami
                mendampingi anak-anak di Lawang agar kembali menemukan
                kegembiraan belajar, melancarkan bacaan, dan bertumbuh dengan
                budi pekerti yang luhur.
              </p>

              <div className="animate-editorial-in animate-delay-180 pt-0.5">
                <a
                  href="#siapa-kami"
                  className="group inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline focus-ring rounded-control py-1"
                >
                  <span>Kenali lebih dekat Rumah Belajar Griya Asih</span>
                  <span
                    aria-hidden="true"
                    className="transition-transform duration-150 group-hover:translate-y-0.5"
                  >
                    ↓
                  </span>
                </a>
              </div>
            </div>
          </div>

          {/* Bintang Panggung: Wide Cinematic Story Showcase + Structured Fact Bar */}
          <HeroStoryShowcase
            slides={HERO_SHOWCASE_SLIDES}
            registeredStudentsValue={data.metrics.registeredStudentsValue}
            volunteerTeachersValue={data.metrics.volunteerTeachersValue}
            activeClassesCount={data.metrics.activeClassesCount}
            educationLevelsValue={data.metrics.educationLevelsValue}
            scheduleDay={data.scheduleDay}
            scheduleHours={data.scheduleHours}
          />
        </div>
      </section>

      {/* BAB 2: CERITA PERJALANAN & DAMPAK NYATA */}
      <section
        id="siapa-kami"
        aria-labelledby="siapa-kami-heading"
        className="bg-surface border-b border-border-subtle py-14 sm:py-20 scroll-mt-20"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch text-left">
              <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-2">
                    <PMKIMarkIcon className="w-6 h-6 text-primary shrink-0" />
                    <span className="type-eyebrow text-primary uppercase tracking-wider">
                      Cerita Perjalanan Kami
                    </span>
                  </div>

                  <h2
                    id="siapa-kami-heading"
                    className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground leading-tight tracking-tight"
                  >
                    {data.missionHeadline}
                  </h2>

                  <p className="text-sm sm:text-base text-secondary-foreground leading-relaxed">
                    Hadir melayani sejak Juli 2025 di lingkungan RAAL Griya Asih
                    Lawang, {data.serviceUnitName} tumbuh sebagai ruang belajar
                    terbuka bagi anak-anak di wilayah {data.subDistrictsLabel}{" "}
                    dan sekitarnya—tanpa memandang latar belakang keluarga, suku,
                    maupun agama.
                  </p>

                  <p className="text-sm sm:text-base text-secondary-foreground leading-relaxed">
                    Lewat pendekatan <em>Happy Learning</em> dan pendampingan
                    membaca intensif 1 jam, anak-anak yang semula ragu dan belum
                    lancar membaca kini tumbuh menjadi pembelajar mandiri yang
                    percaya diri mengikuti jenjang kelasnya.
                  </p>
                </div>

                <blockquote className="border-l-2 border-primary pl-4 py-1 font-display italic text-base sm:text-lg text-foreground">
                  {data.philosophyQuote}
                </blockquote>
              </div>

              {/* Kartu Komitmen Hangat */}
              <div className="lg:col-span-5 rounded-feature bg-primary text-primary-foreground p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-primary-foreground/75">
                      Komitmen Pelayanan
                    </p>
                    <p className="font-display text-2xl font-bold leading-snug">
                      {data.sloganEnglish} — {data.sloganIndonesian}
                    </p>
                  </div>

                  <div className="space-y-3 pt-1">
                    {[
                      {
                        title: "100% bebas biaya selamanya",
                        desc: "Seluruh bimbingan belajar diselenggarakan gratis tanpa pungutan apa pun.",
                      },
                      {
                        title: "Pendekatan Happy Learning",
                        desc: "Suasana sabar tanpa tekanan agar setiap anak menemukan kegembiraan belajar.",
                      },
                      {
                        title: "Privasi & martabat anak terjaga",
                        desc: "Data anak terlindungi dan foto kegiatan hanya terbit atas persetujuan wali.",
                      },
                    ].map((item) => (
                      <div
                        key={item.title}
                        className="rounded-control bg-primary-foreground/10 border border-primary-foreground/15 px-4 py-3 space-y-0.5"
                      >
                        <p className="text-sm font-semibold text-white flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-accent-400 shrink-0"
                          />
                          <span>{item.title}</span>
                        </p>
                        <p className="text-xs text-primary-foreground/85 pl-3.5 leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="text-xs text-primary-foreground/80 border-t border-primary-foreground/15 pt-3">
                  Naungan pelayanan {data.organizationName}
                </p>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* BAB 3: EMPAT PILAR KURIKULUM + SEKILAS KELAS AKTIF LIVE */}
      <section
        aria-labelledby="intip-program-heading"
        className="bg-background py-14 sm:py-20 border-b border-border-subtle"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <RevealOnScroll>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-left">
              <div className="space-y-1.5">
                <p className="type-eyebrow text-primary uppercase tracking-wider">
                  Kurikulum &amp; Kelas Aktif
                </p>
                <h2
                  id="intip-program-heading"
                  className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground tracking-tight"
                >
                  Apa yang dipelajari anak-anak setiap pekan?
                </h2>
                <p className="text-sm text-secondary-foreground max-w-2xl">
                  Kurikulum terarah yang disinkronkan langsung dari ruang kerja
                  akademik pengurus.
                </p>
              </div>
              <Link
                href="/program"
                className="group inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline shrink-0 focus-ring rounded-control"
              >
                <span>Detail kurikulum &amp; jadwal</span>
                <span
                  aria-hidden="true"
                  className="transition-transform duration-150 group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 text-left">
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

          {/* Strip Sekilas Kelas yang Sedang Dibuka (Live dari Workspace) */}
          {data.activeClasses.length > 0 && (
            <RevealOnScroll>
              <div className="rounded-card bg-surface border border-border p-5 sm:p-6 space-y-4 text-left">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg sm:text-xl font-bold text-foreground">
                      Kelas yang sedang dibuka
                      {data.activeAcademicYearName
                        ? ` (TA ${data.activeAcademicYearName})`
                        : ""}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Status ketersediaan kursi diperbarui langsung dari data
                      penempatan kelas.
                    </p>
                  </div>
                  <Link
                    href="/program#kelas"
                    className="text-xs font-semibold text-primary hover:underline shrink-0"
                  >
                    Lihat detail kelas →
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {data.activeClasses.slice(0, 6).map((cls) => (
                    <div
                      key={cls.id}
                      className="rounded-control bg-background border border-border-subtle px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {cls.name}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          Jenjang {cls.category} •{" "}
                          {cls.remainingSeats > 0
                            ? `Sisa ${cls.remainingSeats} kursi`
                            : "Kuota penuh"}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "rounded-pill border px-2.5 py-0.5 text-[11px] font-semibold shrink-0",
                          getAvailabilityBadgeClass(cls.availabilityStatus)
                        )}
                      >
                        {cls.availabilityLabel}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </RevealOnScroll>
          )}
        </div>
      </section>

      {/* BAB 4: SOROTAN KABAR & DOKUMENTASI KOMUNITAS */}
      <section
        aria-labelledby="sorotan-kabar-heading"
        className="bg-surface border-b border-border-subtle py-14 sm:py-20"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 text-left">
          <RevealOnScroll>
            <div className="flex flex-col items-start gap-2">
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
                className="group text-sm font-semibold text-primary hover:underline inline-flex items-center gap-1 focus-ring rounded-control"
              >
                <span>Semua kabar &amp; foto</span>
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
                    className="group flex flex-col overflow-hidden rounded-card bg-background border border-border hover:border-primary/40 hover:-translate-y-0.5 transition-all duration-200 h-full focus-ring"
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-subtle">
                      <Image
                        src={primaryCoverUrl}
                        alt={primaryArticle.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 640px"
                        unoptimized={primaryCoverUrl.includes(
                          "/storage/v1/object/sign/"
                        )}
                        className="object-cover object-[center_52%] transition-transform duration-300 ease-out group-hover:scale-[1.035]"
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
                      className="group flex flex-col justify-between overflow-hidden rounded-card bg-background border border-border hover:border-primary/40 hover:-translate-y-0.5 transition-all duration-200 h-full focus-ring"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-subtle">
                        <Image
                          src={secondaryCoverUrl}
                          alt={secondaryItem.item.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 440px"
                          unoptimized={secondaryCoverUrl.includes(
                            "/storage/v1/object/sign/"
                          )}
                          className="object-cover object-[center_52%] transition-transform duration-300 ease-out group-hover:scale-[1.035]"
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
                      className="group flex flex-col justify-between overflow-hidden rounded-card bg-background border border-border hover:border-primary/40 hover:-translate-y-0.5 transition-all duration-200 h-full focus-ring"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-subtle">
                        <Image
                          src={secondaryCoverUrl}
                          alt={secondaryItem.item.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 440px"
                          unoptimized={secondaryCoverUrl.includes(
                            "/storage/v1/object/sign/"
                          )}
                          className="object-cover object-[center_52%] transition-transform duration-300 ease-out group-hover:scale-[1.035]"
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
            <div className="p-8 rounded-card bg-background border border-border-subtle text-center space-y-2">
              <p className="text-sm font-semibold text-foreground">
                Kabar dan dokumentasi terbaru segera hadir.
              </p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Pengurus hanya menerbitkan dokumentasi kegiatan yang telah
                mendapatkan persetujuan foto dan peninjauan privasi.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* BAB 5: TIM PENGAJAR RELAWAN & AJAKAN BERGABUNG */}
      {previewTeachers.length > 0 && (
        <section
          aria-labelledby="tim-pengajar-heading"
          className="bg-background py-14 sm:py-16"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <RevealOnScroll>
              <div className="flex flex-col items-start gap-2 text-left">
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
                  className="group inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline focus-ring rounded-control"
                >
                  <span>Lihat semua pengajar</span>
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

      <section
        aria-labelledby="cta-heading"
        className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10"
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
