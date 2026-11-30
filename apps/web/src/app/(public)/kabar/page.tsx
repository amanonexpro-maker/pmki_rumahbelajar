import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { HOURS } from "@/config/site";
import {
  getPublicPortalData,
  KabarFeedView,
  PublicNavbar,
} from "@/features/public";

export const metadata: Metadata = {
  title: "Kabar Griya Asih | Rumah Belajar Griya Asih Lawang",
  description:
    "Kabar terkini seputar kegiatan bimbingan belajar, kisah kemajuan anak, dan dokumentasi komunitas Rumah Belajar Griya Asih di Lawang.",
};

function KabarFeedSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="min-h-[500px] rounded-card bg-surface-subtle border border-border-subtle animate-pulse p-6 space-y-6"
    >
      <div className="flex gap-2">
        <div className="h-10 w-24 bg-border rounded-pill" />
        <div className="h-10 w-24 bg-border rounded-pill" />
        <div className="h-10 w-24 bg-border rounded-pill" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="h-64 bg-surface rounded-card border border-border"
          />
        ))}
      </div>
    </div>
  );
}

/**
 * PublicKabarPage — Warta, Galeri Dokumentasi & Agenda Live dari Workspace Publikasi.
 */
export default async function PublicKabarPage() {
  "use cache";
  cacheLife("hours");
  const data = await getPublicPortalData();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      <PublicNavbar activeSection="kabar" />

      <main className="flex-1 py-8 sm:py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-14">
          {/* 1. Header Editorial */}
          <div className="space-y-2 max-w-2xl text-left">
            <p className="type-eyebrow text-primary uppercase tracking-wider">
              Warta &amp; Dokumentasi Komunitas
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              Kabar Griya Asih
            </h1>
            <p className="font-sans text-xs sm:text-sm text-secondary-foreground leading-relaxed">
              Cerita kebaikan, dokumentasi kegiatan belajar yang lolos tinjauan
              privasi, serta warta terkini kebersamaan anak-anak dan pengajar
              relawan di {data.serviceUnitName}.
            </p>
          </div>

          {/* 2. Filter Segmented Control, Feed Hybrid Kartu, & Lightbox Album */}
          <Suspense fallback={<KabarFeedSkeleton />}>
            <KabarFeedView
              newsItems={data.newsItems}
              galleryItems={data.galleryItems}
            />
          </Suspense>

          {/* 3. Agenda & Jadwal Kegiatan (Live dari Publikasi Kategori AGENDA + Jadwal Rutin) */}
          <section
            id="agenda"
            aria-labelledby="agenda-heading"
            className="pt-10 border-t border-border space-y-6 text-left"
          >
            <div className="space-y-1">
              <span className="font-semibold text-xs uppercase tracking-wider text-primary">
                Catat Tanggal Penting
              </span>
              <h2
                id="agenda-heading"
                className="font-display text-xl sm:text-2xl font-bold text-foreground tracking-tight"
              >
                Agenda &amp; jadwal kegiatan
              </h2>
            </div>

            <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-border">
              {/* Jadwal mingguan rutin */}
              <div className="relative flex items-start gap-3">
                <div
                  className="absolute -left-6 top-1.5 w-2.5 h-2.5 rounded-full bg-primary shrink-0"
                  aria-hidden="true"
                />
                <div className="space-y-0.5 text-xs sm:text-sm">
                  <p className="font-bold text-foreground font-mono tabular-nums text-xs">
                    {HOURS.day} ({HOURS.window})
                  </p>
                  <p className="text-foreground font-semibold">
                    Sesi bimbingan belajar mingguan
                  </p>
                  <p className="text-muted-foreground text-xs leading-relaxed max-w-xl">
                    {HOURS.arriveNote} Terbuka tanpa biaya di{" "}
                    {data.serviceUnitName}.
                  </p>
                </div>
              </div>

              {/* Agenda live dari Workspace Publishing (kategori AGENDA) */}
              {data.upcomingAgendas.map((agenda) => (
                <div
                  key={agenda.id}
                  className="relative flex items-start gap-3"
                >
                  <div
                    className="absolute -left-6 top-1.5 w-2.5 h-2.5 rounded-full bg-activity shrink-0"
                    aria-hidden="true"
                  />
                  <div className="space-y-1 text-xs sm:text-sm">
                    <p className="font-bold text-primary font-mono tabular-nums text-xs">
                      {agenda.dateLabel}
                      {agenda.location ? ` • ${agenda.location}` : ""}
                    </p>
                    <Link
                      href={`/kabar/${agenda.slug}`}
                      className="block font-semibold text-foreground hover:text-primary hover:underline focus-ring rounded-xs"
                    >
                      {agenda.title}
                    </Link>
                    <p className="text-muted-foreground text-xs leading-relaxed max-w-xl">
                      {agenda.excerpt}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
