import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { ICON_MAP } from "@/config/icons";
import { ADDRESS, HOURS, MAPS_LOCATION } from "@/config/site";
import {
  getPublicPortalData,
  PublicNavbar,
  RevealOnScroll,
  VolunteerGrid,
  type PublicActiveClassDTO,
  type PublicProgramItemDTO,
} from "@/features/public";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Program & Jadwal Belajar | Rumah Belajar Griya Asih Lawang",
  description:
    `Kurikulum Happy Learning (Matematika Ceria, Bahasa Inggris Praktis, Pendidikan Karakter, Kelas Khusus Membaca 1 Jam), kelas aktif, dan jadwal belajar ${HOURS.day} ${HOURS.window} di RAAL Griya Asih Lawang.`,
};

function getProgramIconKey(id: string): string {
  if (id.includes("matematika")) return "math";
  if (id.includes("inggris") || id.includes("membaca")) return "literacy";
  return "karakter";
}

function getProgramTone(tone: PublicProgramItemDTO["accentTone"]) {
  switch (tone) {
    case "info":
      return {
        surface: "bg-info-soft/45 border-info-border",
        icon: "bg-surface text-info border-info-border",
        eyebrow: "text-info",
        numeral: "text-info/15",
      };
    case "learning":
      return {
        surface: "bg-learning-soft/45 border-learning-border",
        icon: "bg-surface text-learning border-learning-border",
        eyebrow: "text-learning",
        numeral: "text-learning/15",
      };
    case "activity":
      return {
        surface: "bg-activity-soft/55 border-activity-border",
        icon: "bg-surface text-activity border-activity-border",
        eyebrow: "text-activity",
        numeral: "text-activity/20",
      };
    default:
      return {
        surface: "bg-success-soft/45 border-success-border",
        icon: "bg-surface text-success border-success-border",
        eyebrow: "text-success",
        numeral: "text-success/15",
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
 * PublicProgramPage — Pusat Akademik Live (Expressive Editorial + 100% Live Workspace).
 */
export default async function PublicProgramPage() {
  "use cache";
  cacheLife("hours");
  const data = await getPublicPortalData();

  const saturdaySlots = data.scheduleSlots.filter(
    (slot) =>
      !slot.activity.toLowerCase().includes("kamis") &&
      !slot.description.toLowerCase().includes("kamis")
  );

  const WaktuIcon = ICON_MAP.waktu;
  const LokasiIcon = ICON_MAP.lokasi;
  const BiayaIcon = ICON_MAP.biaya;

  const formattedAddress = `${ADDRESS.street}, ${ADDRESS.rtRw}, ${ADDRESS.desa}, ${ADDRESS.kecamatan}, ${ADDRESS.kabupaten} ${ADDRESS.postalCode}`;
  const headerPhoto =
    data.galleryItems[1]?.signedReadUrl ??
    data.galleryItems[0]?.signedReadUrl ??
    "/images/gallery/griya_asih_8.jpg";

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      <PublicNavbar activeSection="program" />

      <main className="flex-1 pb-16">
        {/* 1. SPLIT EDITORIAL HEADER */}
        <section
          id="filosofi"
          aria-labelledby="program-header-headline"
          className="relative overflow-hidden bg-background border-b border-border-subtle py-10 sm:py-14 lg:py-16"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-primary-soft/50 blur-3xl"
          />
          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              <div className="lg:col-span-7 space-y-4 text-left">
                <div className="animate-editorial-in inline-flex flex-wrap items-center gap-2 rounded-pill bg-primary-soft border border-primary/15 px-3.5 py-1 text-xs font-semibold text-primary">
                  <span>Kurikulum &amp; Program Belajar</span>
                  {data.activeAcademicYearName && (
                    <>
                      <span aria-hidden="true" className="opacity-40">
                        •
                      </span>
                      <span>Tahun Ajaran {data.activeAcademicYearName}</span>
                    </>
                  )}
                </div>
                <h1
                  id="program-header-headline"
                  className="animate-editorial-in animate-delay-60 font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-bold text-foreground tracking-tight leading-[1.1]"
                >
                  Pendampingan belajar yang{" "}
                  <span className="italic text-primary">hangat &amp; terarah</span>{" "}
                  untuk jenjang {data.metrics.educationLevelsValue}.
                </h1>
                <p className="animate-editorial-in animate-delay-120 font-sans text-sm sm:text-base text-secondary-foreground leading-relaxed max-w-2xl">
                  Setiap anak memiliki kesempatan untuk berkembang. Seluruh sesi
                  bimbingan belajar dilaksanakan{" "}
                  {data.scheduleDay.toLowerCase()} pukul {data.scheduleHours} di{" "}
                  {data.serviceUnitName} bersama{" "}
                  {data.volunteerTeachers.length > 0
                    ? `${data.volunteerTeachers.length} pengajar relawan`
                    : "para pengajar relawan"}
                  .
                </p>
              </div>

              <div className="lg:col-span-5 animate-mosaic-in animate-delay-120">
                <div className="overflow-hidden rounded-hero border border-border bg-surface">
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-subtle">
                    <Image
                      src={headerPhoto}
                      alt={`Suasana belajar di ${data.serviceUnitName}`}
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 440px"
                      unoptimized={headerPhoto.includes(
                        "/storage/v1/object/sign/"
                      )}
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs border-t border-border-subtle">
                    <span className="font-semibold text-foreground">
                      {data.scheduleDay} • {data.scheduleHours}
                    </span>
                    <span className="rounded-pill bg-primary-soft px-2.5 py-0.5 font-semibold text-primary">
                      100% bebas biaya
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. KELAS & KETERSEDIAAN KURSI AKTIF (100% Live dari Workspace Academic) */}
        <section
          id="kelas"
          aria-labelledby="kelas-heading"
          className="bg-surface border-b border-border-subtle py-12 sm:py-16 scroll-mt-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 text-left">
            <RevealOnScroll>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="space-y-1">
                  <p className="type-eyebrow text-primary uppercase tracking-wider">
                    Kelas Aktif
                    {data.activeAcademicYearName
                      ? ` • TA ${data.activeAcademicYearName}`
                      : ""}
                  </p>
                  <h2
                    id="kelas-heading"
                    className="font-display text-2xl sm:text-3xl font-bold text-foreground tracking-tight"
                  >
                    Rombongan belajar yang sedang dibuka
                  </h2>
                  <p className="text-xs sm:text-sm text-secondary-foreground">
                    Ketersediaan kursi diperbarui otomatis sesuai penempatan
                    peserta didik di ruang kerja pengurus.
                  </p>
                </div>
                <Link
                  href="/kontak?tab=siswa"
                  className="inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-5 py-2.5 text-xs sm:text-sm font-semibold text-primary-foreground hover:bg-primary-hover transition-colors shrink-0 focus-ring"
                >
                  Daftarkan peserta didik
                </Link>
              </div>
            </RevealOnScroll>

            {data.activeClasses.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.activeClasses.map((cls, idx) => (
                  <RevealOnScroll key={cls.id} delayMs={idx * 45}>
                    <div className="h-full rounded-card bg-background border border-border p-5 flex flex-col justify-between gap-4 hover:border-primary/40 hover:-translate-y-0.5 transition-all duration-200">
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="inline-flex items-center rounded-pill bg-surface border border-border px-2.5 py-0.5 text-[11px] font-semibold text-secondary-foreground">
                            Jenjang {cls.category}
                          </span>
                          <span
                            className={cn(
                              "inline-flex items-center rounded-pill border px-2.5 py-0.5 text-[11px] font-semibold",
                              getAvailabilityBadgeClass(cls.availabilityStatus)
                            )}
                          >
                            {cls.availabilityLabel}
                          </span>
                        </div>

                        <div>
                          <h3 className="font-display text-lg font-bold text-foreground">
                            {cls.name}
                          </h3>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {cls.roomName ?? "Ruang belajar Griya Asih"}
                          </p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-border-subtle flex items-center justify-between gap-2 text-xs">
                        <span className="text-secondary-foreground truncate">
                          {cls.mainTeacherName
                            ? `Pengajar: ${cls.mainTeacherName}`
                            : "Tim pengajar relawan"}
                        </span>
                        <span className="font-mono font-semibold text-foreground shrink-0 tabular-nums">
                          {cls.remainingSeats > 0
                            ? `Sisa ${cls.remainingSeats} kursi`
                            : "Kuota penuh"}
                        </span>
                      </div>
                    </div>
                  </RevealOnScroll>
                ))}
              </div>
            ) : (
              <div className="rounded-card bg-background border border-border-subtle p-6 text-center space-y-1.5">
                <p className="text-sm font-semibold text-foreground">
                  Daftar kelas tahun ajaran baru sedang disiapkan.
                </p>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  Hubungi pengurus melalui halaman Kontak untuk informasi
                  penempatan kelas terdekat.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* 3. DETAIL KURIKULUM (Tinted Grid 2x2 Langsung Terbaca) */}
        <section
          id="kurikulum"
          aria-labelledby="kurikulum-heading"
          className="bg-background py-12 sm:py-16 scroll-mt-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 text-left">
            <RevealOnScroll>
              <div className="space-y-1 max-w-2xl">
                <p className="type-eyebrow text-primary uppercase tracking-wider">
                  Pilihan Kurikulum
                </p>
                <h2
                  id="kurikulum-heading"
                  className="font-display text-2xl sm:text-3xl font-bold text-foreground tracking-tight"
                >
                  Empat pilar pembelajaran terarah
                </h2>
                <p className="text-xs sm:text-sm text-secondary-foreground">
                  Pendekatan Happy Learning yang memadukan penguatan akademik,
                  kelancaran membaca, dan pembentukan budi pekerti.
                </p>
              </div>
            </RevealOnScroll>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {data.programs.map((program, idx) => {
                const iconKey = getProgramIconKey(program.id);
                const IconComp = ICON_MAP[iconKey] ?? ICON_MAP.program;
                const tone = getProgramTone(program.accentTone);

                return (
                  <RevealOnScroll key={program.id} delayMs={idx * 45}>
                    <article
                      className={cn(
                        "relative h-full overflow-hidden rounded-card border p-5 sm:p-6 flex flex-col justify-between gap-4",
                        tone.surface
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "pointer-events-none absolute right-5 top-3 font-display text-5xl sm:text-6xl font-bold leading-none select-none",
                          tone.numeral
                        )}
                      >
                        {program.number}
                      </span>

                      <div className="relative space-y-4">
                        <div className="flex items-start justify-between gap-3 pr-10">
                          <div className="flex items-center gap-3">
                            <div
                              className={cn(
                                "w-10 h-10 rounded-control border flex items-center justify-center shrink-0",
                                tone.icon
                              )}
                            >
                              {IconComp && (
                                <IconComp
                                  aria-hidden="true"
                                  className="w-5 h-5 shrink-0"
                                />
                              )}
                            </div>
                            <div>
                              <p
                                className={cn(
                                  "text-[11px] font-semibold uppercase tracking-wider",
                                  tone.eyebrow
                                )}
                              >
                                Pilar {program.number}
                                {program.badgeText
                                  ? ` • ${program.badgeText}`
                                  : ""}
                              </p>
                              <h3 className="font-display text-lg sm:text-xl font-bold text-foreground leading-snug">
                                {program.title}
                              </h3>
                            </div>
                          </div>
                        </div>

                        <p className="text-xs sm:text-sm text-secondary-foreground leading-relaxed">
                          {program.description}
                        </p>

                        {program.highlights.length > 0 && (
                          <ul className="space-y-1.5 list-disc pl-5 text-xs text-secondary-foreground">
                            {program.highlights.map((point) => (
                              <li key={point} className="leading-relaxed">
                                {point}
                              </li>
                            ))}
                          </ul>
                        )}

                        {program.storyHighlight && (
                          <div className="rounded-control bg-surface border-l-2 border-primary p-3 text-xs text-foreground italic leading-relaxed">
                            {program.storyHighlight}
                          </div>
                        )}
                      </div>

                      <p className="relative pt-3 border-t border-border/60 text-xs text-secondary-foreground">
                        <span className="font-semibold text-foreground">
                          Sasaran:
                        </span>{" "}
                        {program.targetNote}
                      </p>
                    </article>
                  </RevealOnScroll>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. JADWAL & LOGISTIK */}
        <section
          id="jadwal"
          aria-labelledby="jadwal-heading"
          className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 sm:pb-16 scroll-mt-20"
        >
          <RevealOnScroll>
            <div className="bg-surface border border-border border-l-4 border-l-primary p-5 sm:p-7 rounded-card space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
                <div className="space-y-0.5">
                  <span className="font-semibold text-xs uppercase tracking-wider text-primary">
                    Jadwal Rutin
                  </span>
                  <h2
                    id="jadwal-heading"
                    className="font-display text-xl sm:text-2xl font-bold text-foreground"
                  >
                    Sesi Belajar Mingguan
                  </h2>
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-pill bg-primary-soft text-xs font-semibold text-primary">
                  {BiayaIcon && (
                    <BiayaIcon aria-hidden="true" className="w-3.5 h-3.5" />
                  )}
                  <span>100% bebas biaya</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div className="flex items-start gap-2.5">
                  {WaktuIcon && (
                    <WaktuIcon
                      aria-hidden="true"
                      className="w-4 h-4 text-primary shrink-0 mt-0.5"
                    />
                  )}
                  <div>
                    <p className="font-semibold text-foreground">
                      Waktu belajar
                    </p>
                    <p className="text-secondary-foreground">
                      {data.scheduleDay} • {data.scheduleHours}
                    </p>
                    <p className="text-muted-foreground text-xs mt-0.5">
                      {HOURS.arriveNote}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  {LokasiIcon && (
                    <LokasiIcon
                      aria-hidden="true"
                      className="w-4 h-4 text-primary shrink-0 mt-0.5"
                    />
                  )}
                  <div>
                    <p className="font-semibold text-foreground">
                      Lokasi belajar
                    </p>
                    <p className="text-secondary-foreground">
                      {formattedAddress}
                    </p>
                    <a
                      href={MAPS_LOCATION.shortUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline mt-1 focus-ring rounded-control"
                    >
                      <span>Lihat lokasi di Google Maps</span>
                      <span aria-hidden="true">→</span>
                    </a>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-border-subtle space-y-3">
                <p className="font-semibold text-xs text-foreground uppercase tracking-wider">
                  Alur sesi hari Sabtu
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  {saturdaySlots.map((slot) => (
                    <div
                      key={`${slot.time}-${slot.activity}`}
                      className="p-3.5 rounded-control bg-surface-subtle border border-border-subtle space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono font-bold text-primary">
                          {slot.time}
                        </span>
                        <span className="px-2 py-0.5 rounded-pill bg-surface border border-border text-muted-foreground font-medium">
                          {slot.tag}
                        </span>
                      </div>
                      <p className="font-semibold text-foreground">
                        {slot.activity}
                      </p>
                      <p className="text-muted-foreground leading-relaxed">
                        {slot.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </RevealOnScroll>
        </section>

        {/* 5. PENGAJAR RELAWAN (Data Live dari Workspace) */}
        <section
          id="relawan"
          aria-labelledby="relawan-heading"
          className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 space-y-5 text-left scroll-mt-20"
        >
          <RevealOnScroll>
            <div className="space-y-1 max-w-3xl">
              <p className="type-eyebrow text-primary uppercase tracking-wider">
                Kekuatan Komunitas
                {data.volunteerTeachers.length > 0
                  ? ` • ${data.volunteerTeachers.length} pengajar aktif`
                  : ""}
              </p>
              <h2
                id="relawan-heading"
                className="font-display text-2xl sm:text-3xl font-bold text-foreground tracking-tight"
              >
                Siapa yang mendampingi?
              </h2>
              <p className="text-xs sm:text-sm text-secondary-foreground leading-relaxed">
                Para pengajar relawan {data.serviceUnitName} berasal dari
                sekolah dan komunitas di sekitar Lawang yang dengan sukarela
                mempersembahkan waktu, keahlian, dan kasih demi masa depan
                peserta didik. Ketuk profil untuk membaca biodata singkat.
              </p>
            </div>
          </RevealOnScroll>

          <VolunteerGrid teachers={data.volunteerTeachers} />
        </section>

        {/* Teaser Penutup */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <RevealOnScroll>
            <div className="rounded-feature bg-primary text-primary-foreground p-7 sm:p-10 text-center space-y-3">
              <h2 className="font-display font-bold text-xl sm:text-2xl">
                Punya pertanyaan seputar kurikulum atau pendaftaran?
              </h2>
              <p className="text-xs sm:text-sm text-primary-foreground/85 max-w-lg mx-auto">
                Pengurus kami siap membantu memberikan informasi lengkap mengenai
                kelas aktif, materi bimbingan, dan pendampingan anak.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <Link
                  href="/kontak?tab=siswa"
                  className="inline-flex min-h-11 items-center justify-center px-6 py-2.5 rounded-control bg-surface text-foreground hover:bg-surface-subtle font-semibold text-xs sm:text-sm transition-colors duration-150 focus-ring"
                >
                  Daftarkan peserta didik
                </Link>
                <Link
                  href="/kontak"
                  className="inline-flex min-h-11 items-center justify-center px-5 py-2.5 rounded-control border border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 font-semibold text-xs sm:text-sm transition-colors duration-150 focus-ring"
                >
                  Hubungi pengurus
                </Link>
              </div>
            </div>
          </RevealOnScroll>
        </section>
      </main>
    </div>
  );
}
