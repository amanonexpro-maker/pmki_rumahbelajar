import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { resolveSharedFinanceReportByToken } from "@/features/finance";

export const metadata: Metadata = {
  title: "Laporan Keuangan Pemangku Kepentingan | Rumah Belajar Griya Asih",
  description:
    "Ringkasan pengelolaan dana Rumah Belajar Griya Asih yang dibagikan secara terkendali untuk pemangku kepentingan.",
};

function formatIdr(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

interface SharedFinancePageProps {
  params: Promise<{ token: string }>;
}

async function SharedFinanceReportContent({
  params,
}: SharedFinancePageProps) {
  const { token } = await params;
  const result = await resolveSharedFinanceReportByToken(token);

  if (!result.success) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 space-y-4">
        <div className="rounded-lg border border-border bg-surface p-8 text-center space-y-3">
          <h1 className="text-xl font-semibold text-foreground">
            Tautan laporan tidak tersedia
          </h1>
          <p className="text-sm text-muted-foreground">{result.error.message}</p>
          <div className="pt-2">
            <Link
              href="/transparansi"
              className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              Lihat transparansi publik
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const report = result.data;
  const { snapshot } = report;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 space-y-8">
      <header className="space-y-2 border-b border-border pb-6">
        <p className="text-xs font-medium uppercase tracking-wide text-primary">
          Laporan Pemangku Kepentingan · Rumah Belajar Griya Asih
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-foreground">
          {report.shareTitle}
        </h1>
        <p className="text-sm text-muted-foreground">
          Periode {report.periodTitle} ({report.periodStart} s.d.{" "}
          {report.periodEnd})
          {report.recipientLabel ? ` · Ditujukan untuk ${report.recipientLabel}` : ""}
        </p>
      </header>

      <section
        aria-label="Ringkasan angka keuangan"
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <div className="rounded-lg border border-border bg-surface p-4 space-y-1">
          <p className="text-xs text-muted-foreground">Total pemasukan</p>
          <p className="text-xl font-semibold tabular-nums text-foreground">
            {formatIdr(snapshot.totalIncome)}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4 space-y-1">
          <p className="text-xs text-muted-foreground">Total penyaluran dana</p>
          <p className="text-xl font-semibold tabular-nums text-foreground">
            {formatIdr(snapshot.totalExpense)}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4 space-y-1">
          <p className="text-xs text-muted-foreground">Saldo akhir kas &amp; bank</p>
          <p className="text-xl font-semibold tabular-nums text-foreground">
            {formatIdr(snapshot.closingBalanceTotal)}
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-lg border border-border bg-surface p-5 space-y-3">
          <h2 className="text-base font-semibold text-foreground">
            Sumber pemasukan
          </h2>
          {snapshot.incomeByCategory.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Belum ada pemasukan tercatat pada periode ini.
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {snapshot.incomeByCategory.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center justify-between gap-2 border-b border-border/60 pb-1.5 last:border-b-0"
                >
                  <span className="text-foreground">{item.label}</span>
                  <span className="font-medium tabular-nums text-foreground">
                    {formatIdr(item.total)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-lg border border-border bg-surface p-5 space-y-3">
          <h2 className="text-base font-semibold text-foreground">
            Pos penyaluran &amp; pengeluaran
          </h2>
          {snapshot.expenseByCategory.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Belum ada pengeluaran tercatat pada periode ini.
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {snapshot.expenseByCategory.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center justify-between gap-2 border-b border-border/60 pb-1.5 last:border-b-0"
                >
                  <span className="text-foreground">{item.label}</span>
                  <span className="font-medium tabular-nums text-foreground">
                    {formatIdr(item.total)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="rounded-lg border border-border bg-surface p-5 space-y-3">
        <h2 className="text-base font-semibold text-foreground">
          Sorotan transaksi periode ini
        </h2>
        {report.highlights.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Tidak ada rincian transaksi terbuka pada periode ini; seluruh
            pengelolaan tercantum pada ringkasan kategori di atas.
          </p>
        ) : (
          <ul className="divide-y divide-border text-sm">
            {report.highlights.map((item, idx) => (
              <li
                key={`${item.transactionDate}-${idx}`}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <p className="font-medium text-foreground">
                    {item.description}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.transactionDate} · {item.categoryLabel}
                  </p>
                </div>
                <span className="font-semibold tabular-nums text-foreground">
                  {item.transactionType === "EXPENSE" ? "-" : "+"}
                  {formatIdr(item.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export default function SharedFinanceReportPage({
  params,
}: SharedFinancePageProps) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-4xl px-4 py-10 space-y-4" aria-hidden="true">
          <div className="h-24 rounded-lg border border-border bg-surface-subtle/50 animate-pulse" />
          <div className="h-44 rounded-lg border border-border bg-surface-subtle/50 animate-pulse" />
        </main>
      }
    >
      <SharedFinanceReportContent params={params} />
    </Suspense>
  );
}

