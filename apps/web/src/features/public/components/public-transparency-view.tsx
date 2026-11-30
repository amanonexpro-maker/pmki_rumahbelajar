import Link from "next/link";
import type { PublicTransparencyPeriodDTO } from "@/features/finance";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatIdr(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDateRange(start: string, end: string): string {
  const fmt = (d: string) =>
    new Date(d).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  return `${fmt(start)} – ${fmt(end)}`;
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "income" | "expense" | "balance";
}) {
  const toneClass =
    tone === "income"
      ? "border-success-border bg-success-soft/30"
      : tone === "expense"
        ? "border-warning-border bg-warning-soft/30"
        : "border-primary/20 bg-primary-soft/30";

  const valueClass =
    tone === "income"
      ? "text-success"
      : tone === "expense"
        ? "text-warning-foreground"
        : "text-primary";

  return (
    <div
      className={`rounded-control border p-4 space-y-1.5 flex-1 min-w-0 ${toneClass}`}
    >
      <p className="text-xs text-muted-foreground leading-snug">{label}</p>
      <p
        className={`text-lg sm:text-xl font-semibold tabular-nums leading-tight ${valueClass}`}
      >
        {value}
      </p>
    </div>
  );
}

function CategoryList({
  items,
  emptyMessage,
}: {
  items: Array<{ categoryId: string | null; label: string; total: number }>;
  emptyMessage: string;
}) {
  if (items.length === 0) {
    return (
      <p className="text-xs text-muted-foreground italic">{emptyMessage}</p>
    );
  }

  return (
    <ul className="space-y-2" aria-label="Daftar kategori">
      {items.map((item) => {
        const pct =
          items.reduce((s, x) => s + x.total, 0) > 0
            ? Math.round((item.total / items.reduce((s, x) => s + x.total, 0)) * 100)
            : 0;

        return (
          <li
            key={item.categoryId ?? item.label}
            className="space-y-1"
            aria-label={`${item.label}: ${formatIdr(item.total)}`}
          >
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-foreground truncate">{item.label}</span>
              <span className="font-medium tabular-nums text-foreground shrink-0">
                {formatIdr(item.total)}
              </span>
            </div>
            {/* Visual proportion bar */}
            <div
              className="h-1 w-full rounded-full bg-border-subtle overflow-hidden"
              aria-hidden="true"
            >
              <div
                className="h-full rounded-full bg-primary/40 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function PeriodCard({ period }: { period: PublicTransparencyPeriodDTO }) {
  const { snapshot } = period;

  return (
    <article
      aria-labelledby={`period-title-${period.periodId}`}
      className="rounded-feature border border-border bg-surface overflow-hidden"
    >
      {/* Period header */}
      <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-border-subtle bg-surface-subtle/50 space-y-1">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-0.5">
            <p className="type-eyebrow text-primary uppercase tracking-wide text-[11px] font-semibold">
              {period.code}
            </p>
            <h2
              id={`period-title-${period.periodId}`}
              className="text-base sm:text-lg font-semibold text-foreground leading-snug"
            >
              {period.title}
            </h2>
            <p className="text-xs text-muted-foreground">
              {formatDateRange(period.periodStart, period.periodEnd)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Governance approved badge */}
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-success-soft border border-success-border px-2.5 py-1 text-[11px] font-medium text-success">
              <span
                aria-hidden="true"
                className="inline-block w-1.5 h-1.5 rounded-full bg-success shrink-0"
              />
              Laporan resmi disetujui
            </span>

            {/* Link to publication if exists */}
            {period.publicationSlug && (
              <Link
                href={`/kabar/${period.publicationSlug}`}
                className="inline-flex items-center gap-1 rounded-pill bg-primary-soft border border-primary/20 px-2.5 py-1 text-[11px] font-medium text-primary hover:bg-primary-soft/70 transition-colors duration-150 focus-ring"
              >
                Baca laporan lengkap
                <span aria-hidden="true">↗</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Summary strip — 3 numbers */}
      <div className="px-5 py-4 sm:px-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <SummaryCard
            label="Total pemasukan"
            value={formatIdr(snapshot.totalIncome)}
            tone="income"
          />
          <SummaryCard
            label="Total penyaluran dana"
            value={formatIdr(snapshot.totalExpense)}
            tone="expense"
          />
          <SummaryCard
            label="Saldo akhir kas & bank"
            value={formatIdr(snapshot.closingBalanceTotal)}
            tone="balance"
          />
        </div>
      </div>

      {/* Category breakdown — income + expense */}
      <div className="px-5 pb-5 sm:px-6 sm:pb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Income categories */}
          <section aria-labelledby={`income-heading-${period.periodId}`}>
            <h3
              id={`income-heading-${period.periodId}`}
              className="text-sm font-semibold text-foreground mb-3 pb-2 border-b border-border-subtle"
            >
              Sumber pemasukan
            </h3>
            <CategoryList
              items={snapshot.incomeByCategory}
              emptyMessage="Belum ada pemasukan tercatat pada periode ini."
            />
          </section>

          {/* Expense categories */}
          <section aria-labelledby={`expense-heading-${period.periodId}`}>
            <h3
              id={`expense-heading-${period.periodId}`}
              className="text-sm font-semibold text-foreground mb-3 pb-2 border-b border-border-subtle"
            >
              Pos penyaluran & pengeluaran
            </h3>
            <CategoryList
              items={snapshot.expenseByCategory}
              emptyMessage="Belum ada pengeluaran tercatat pada periode ini."
            />
          </section>
        </div>
      </div>

      {/* Approval date footnote */}
      {period.approvedAt && (
        <div className="px-5 py-3 sm:px-6 border-t border-border-subtle bg-surface-subtle/30">
          <p className="text-[11px] text-muted-foreground">
            Disetujui pada{" "}
            {new Date(period.approvedAt).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
            {" "}· Jumlah transaksi: {snapshot.transactionCount}
          </p>
        </div>
      )}
    </article>
  );
}

// ---------------------------------------------------------------------------
// Empty State
// ---------------------------------------------------------------------------

function TransparencyEmptyState() {
  return (
    <div className="text-center py-16 px-6 space-y-4 max-w-md mx-auto">
      {/* Decorative icon placeholder */}
      <div
        aria-hidden="true"
        className="w-16 h-16 mx-auto rounded-full bg-primary-soft border border-primary/20 flex items-center justify-center"
      >
        <span className="text-2xl select-none" aria-hidden="true">
          📋
        </span>
      </div>
      <div className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">
          Laporan belum tersedia
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Belum ada laporan keuangan yang diterbitkan. Laporan periode berjalan
          sedang disusun dan ditinjau oleh pengurus sebelum dipublikasikan.
        </p>
      </div>
      <p className="text-xs text-muted-foreground">
        Proses ini memerlukan verifikasi dan persetujuan resmi — bagian dari
        komitmen kami terhadap akuntabilitas.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main exported component (Server Component — no "use client")
// ---------------------------------------------------------------------------

interface PublicTransparencyViewProps {
  periods: PublicTransparencyPeriodDTO[];
}

/**
 * PublicTransparencyView — renders approved public finance periods.
 *
 * Rules:
 * - Only receives periods already approved & public (filtered by service layer).
 * - NEVER shows individual donor/student names (aggregate only).
 * - Design: "Public is expressive" palette 70/20/10. No shadows. No animations.
 * - Mobile-first: 375px minimum.
 */
export function PublicTransparencyView({
  periods,
}: PublicTransparencyViewProps) {
  if (periods.length === 0) {
    return <TransparencyEmptyState />;
  }

  return (
    <div className="space-y-6">
      {periods.map((period) => (
        <PeriodCard key={period.periodId} period={period} />
      ))}

      {/* Privacy note at the bottom */}
      <aside
        aria-label="Catatan privasi"
        className="rounded-control border border-border-subtle bg-surface-subtle/60 px-5 py-4 text-xs text-muted-foreground leading-relaxed space-y-1"
      >
        <p className="font-medium text-foreground">Tentang laporan ini</p>
        <p>
          Seluruh laporan di halaman ini telah melalui proses verifikasi
          internal dan mendapat persetujuan resmi dari pengurus. Data yang
          ditampilkan bersifat agregat — tanpa nama individu donatur, peserta
          didik, atau penerima manfaat — sesuai kebijakan privasi kami.
        </p>
        <p>
          Laporan periode berjalan akan tersedia setelah proses penutupan,
          verifikasi, dan persetujuan selesai.
        </p>
      </aside>
    </div>
  );
}

