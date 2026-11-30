import { Suspense } from "react";
import type { Metadata } from "next";
import { listApprovedPublicTransparencyPeriods } from "@/features/finance";
import { PublicNavbar, PublicTransparencyView } from "@/features/public";

export const metadata: Metadata = {
  title: "Transparansi | Rumah Belajar Griya Asih",
  description:
    "Laporan pengelolaan dana Rumah Belajar Griya Asih yang telah diverifikasi dan disetujui secara resmi untuk akuntabilitas publik.",
};

async function TransparencyPeriodsContent() {
  const periods = await listApprovedPublicTransparencyPeriods();
  return <PublicTransparencyView periods={periods} />;
}

function TransparencyLoadingFallback() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="h-44 rounded-feature border border-border-subtle bg-surface-subtle/50 animate-pulse" />
      <div className="h-44 rounded-feature border border-border-subtle bg-surface-subtle/50 animate-pulse" />
    </div>
  );
}

export default function PublicTransparencyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      <PublicNavbar activeSection="transparansi" />

      <main className="flex-1 pb-16">
        {/* Editorial Header */}
        <section
          aria-labelledby="transparansi-headline"
          className="bg-background border-b border-border-subtle py-10 sm:py-14"
        >
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
            <div className="inline-flex items-center gap-2 rounded-pill bg-primary-soft border border-primary/15 px-3.5 py-1 text-xs font-semibold text-primary">
              <span>Akuntabilitas Publik</span>
            </div>
            <h1
              id="transparansi-headline"
              className="font-display text-3xl sm:text-4xl font-bold text-foreground tracking-tight"
            >
              Transparansi Keuangan
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl">
              Laporan pengelolaan dana yang telah disetujui dan teraudit sebagai
              bentuk tanggung jawab kami kepada donatur, relawan, dan masyarakat.
            </p>
          </div>
        </section>

        {/* Approved Periods List */}
        <section
          aria-label="Daftar laporan keuangan publik"
          className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10"
        >
          <Suspense fallback={<TransparencyLoadingFallback />}>
            <TransparencyPeriodsContent />
          </Suspense>
        </section>
      </main>
    </div>
  );
}

