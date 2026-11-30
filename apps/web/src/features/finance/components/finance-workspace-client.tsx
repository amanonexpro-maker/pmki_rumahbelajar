"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Plus, Wallet, XCircle } from "lucide-react";
import { Badge, Button } from "@/components/ui";
import {
  DataTable,
  FeedbackBanner,
  MobileCardList,
  PageHeader,
  SearchToolbar,
  SummaryStrip,
  type DataTableColumn,
} from "@/components/patterns";
import {
  FINANCE_TRANSACTION_STATUS_META,
  type FinanceTransactionStatus,
} from "@/lib/status";
import { SUCCESS_MESSAGES } from "@/lib/messages";
import {
  closeFinancePeriodAction,
  createFinanceAccountAction,
  createFinanceCategoryAction,
  createFinancePeriodAction,
  createFinanceShareLinkAction,
  createPublicationDraftFromFinancePeriodAction,
  recordFinanceTransactionAction,
  revokeFinanceShareLinkAction,
  submitFinancePeriodToGovernanceAction,
  verifyFinanceTransactionAction,
  voidFinanceTransactionAction,
} from "../actions/finance-actions";
import {
  FINANCE_ACCOUNT_TYPE_LABELS,
  FINANCE_TRANSACTION_TYPE_LABELS,
  type FinanceAccountDTO,
  type FinanceCategoryDTO,
  type FinancePeriodDTO,
  type FinanceShareLinkDTO,
  type FinanceTransactionDTO,
} from "../types/finance-types";
import {
  FinanceAccountDialog,
  FinanceCategoryDialog,
} from "./finance-account-category-dialogs";
import {
  FinancePeriodDialog,
  FinancePeriodsTab,
  FinanceShareLinkDialog,
  FinanceShareLinksTab,
} from "./finance-periods-share-tabs";
import { FinanceTransactionDialog } from "./finance-transaction-dialog";
import { FinanceVoidDialog } from "./finance-void-dialog";

function formatIdr(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

interface FinanceWorkspaceClientProps {
  currentUserId: string;
  initialTab: "transactions" | "accounts" | "periods" | "share";
  accounts: FinanceAccountDTO[];
  categories: FinanceCategoryDTO[];
  transactions: FinanceTransactionDTO[];
  periods: FinancePeriodDTO[];
  shareLinks: FinanceShareLinkDTO[];
  permissions: {
    canManageAccount: boolean;
    canCreateTransaction: boolean;
    canVerifyTransaction: boolean;
    canVoidTransaction: boolean;
    canClosePeriod: boolean;
    canManageShare: boolean;
  };
}

export function FinanceWorkspaceClient({
  currentUserId,
  initialTab,
  accounts,
  categories,
  transactions,
  periods,
  shareLinks,
  permissions,
}: FinanceWorkspaceClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [txDialogOpen, setTxDialogOpen] = React.useState(false);
  const [accountDialogOpen, setAccountDialogOpen] = React.useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = React.useState(false);
  const [periodDialogOpen, setPeriodDialogOpen] = React.useState(false);
  const [shareDialogOpen, setShareDialogOpen] = React.useState(false);
  const [createdTokenUrl, setCreatedTokenUrl] = React.useState<string | null>(
    null
  );
  const [voidTarget, setVoidTarget] =
    React.useState<FinanceTransactionDTO | null>(null);
  const [feedback, setFeedback] = React.useState<{
    tone: "success" | "danger";
    message: string;
  } | null>(null);

  const tabParam = searchParams.get("tab");
  const activeTab =
    tabParam === "accounts" || tabParam === "periods" || tabParam === "share"
      ? tabParam
      : initialTab;
  const searchQuery = searchParams.get("search") ?? "";
  const typeFilter = searchParams.get("type") ?? "ALL";
  const statusFilter = searchParams.get("status") ?? "ALL";

  function updateQueryParam(key: string, value: string | null) {
    const next = new URLSearchParams(searchParams.toString());
    if (!value || value === "ALL") {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }

  const totals = React.useMemo(() => {
    let income = 0;
    let expense = 0;
    let pendingVerify = 0;
    for (const tx of transactions) {
      if (tx.status === "RECORDED") pendingVerify += 1;
      if (tx.status !== "RECORDED" && tx.status !== "VERIFIED") continue;
      if (tx.transactionType === "INCOME") income += tx.amount;
      if (tx.transactionType === "EXPENSE") expense += tx.amount;
    }
    const totalBalance = accounts.reduce((acc, a) => acc + a.currentBalance, 0);
    return { income, expense, pendingVerify, totalBalance };
  }, [accounts, transactions]);

  const filteredTransactions = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== "ALL" && tx.transactionType !== typeFilter) return false;
      if (statusFilter !== "ALL" && tx.status !== statusFilter) return false;
      if (!q) return true;
      return (
        tx.description.toLowerCase().includes(q) ||
        tx.transactionNumber.toLowerCase().includes(q) ||
        tx.accountName.toLowerCase().includes(q) ||
        (tx.categoryName ?? "").toLowerCase().includes(q)
      );
    });
  }, [transactions, searchQuery, typeFilter, statusFilter]);

  async function handleVerify(txId: string) {
    const res = await verifyFinanceTransactionAction(txId);
    if (!res.success) {
      setFeedback({ tone: "danger", message: res.error.message });
      return;
    }
    setFeedback({
      tone: "success",
      message: SUCCESS_MESSAGES.financeTransactionVerified,
    });
    router.refresh();
  }

  const columns: DataTableColumn<FinanceTransactionDTO>[] = [
    {
      id: "date",
      header: "Tanggal & nomor",
      cell: (row) => (
        <div className="space-y-0.5">
          <div className="text-sm font-medium text-foreground">
            {row.transactionDate}
          </div>
          <div className="text-xs text-muted-foreground">
            {row.transactionNumber}
          </div>
        </div>
      ),
    },
    {
      id: "detail",
      header: "Keterangan & akun",
      cell: (row) => (
        <div className="space-y-0.5 min-w-0">
          <div className="text-sm font-medium text-foreground truncate">
            {row.description}
          </div>
          <div className="text-xs text-muted-foreground">
            {FINANCE_TRANSACTION_TYPE_LABELS[row.transactionType]} ·{" "}
            {row.accountName}
            {row.destinationAccountName
              ? ` -> ${row.destinationAccountName}`
              : row.categoryName
                ? ` · ${row.categoryName}`
                : ""}
          </div>
        </div>
      ),
    },
    {
      id: "amount",
      header: "Nominal",
      align: "right",
      cell: (row) => (
        <span className="text-sm font-semibold tabular-nums text-foreground">
          {row.transactionType === "EXPENSE" ? "-" : ""}
          {formatIdr(row.amount)}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: (row) => {
        const meta =
          FINANCE_TRANSACTION_STATUS_META[
            row.status as FinanceTransactionStatus
          ];
        return <Badge variant={meta.tone}>{meta.label}</Badge>;
      },
    },
    {
      id: "actions",
      header: "Tindakan",
      align: "right",
      cell: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          {permissions.canVerifyTransaction &&
            row.status === "RECORDED" &&
            row.createdBy !== currentUserId && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => handleVerify(row.id)}
              >
                <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                Verifikasi
              </Button>
            )}
          {permissions.canVoidTransaction && row.status !== "VOIDED" && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setVoidTarget(row)}
            >
              <XCircle className="h-3.5 w-3.5 mr-1" />
              Batalkan
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Keuangan"
        description="Pencatatan pemasukan, pengeluaran, dan mutasi antarkas yang transparan dan siap diaudit."
        primaryAction={
          permissions.canCreateTransaction ? (
            <Button
              variant="primary"
              onClick={() => setTxDialogOpen(true)}
              disabled={accounts.length === 0}
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Catat transaksi
            </Button>
          ) : undefined
        }
        secondaryActions={
          permissions.canManageAccount ? (
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                onClick={() => setAccountDialogOpen(true)}
              >
                Tambah kas/rekening
              </Button>
              <Button
                variant="secondary"
                onClick={() => setCategoryDialogOpen(true)}
              >
                Tambah kategori
              </Button>
            </div>
          ) : undefined
        }
      />

      {feedback && (
        <FeedbackBanner
          tone={feedback.tone}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <SummaryStrip
        ariaLabel="Ringkasan posisi keuangan"
        items={[
          {
            id: "balance",
            label: "Total saldo kas & rekening",
            value: formatIdr(totals.totalBalance),
            context: `${accounts.length} akun aktif`,
          },
          {
            id: "income",
            label: "Total pemasukan tercatat",
            value: formatIdr(totals.income),
            context: "Tidak termasuk transfer antarkas",
          },
          {
            id: "expense",
            label: "Total pengeluaran tercatat",
            value: formatIdr(totals.expense),
            context: "Tidak termasuk transfer antarkas",
          },
          {
            id: "pending",
            label: "Menunggu verifikasi",
            value: `${totals.pendingVerify} transaksi`,
            context: "Memerlukan verifikasi pihak kedua",
          },
        ]}
      />

      <div
        role="tablist"
        aria-label="Bagian workspace Keuangan"
        className="flex items-center gap-1 border-b border-border"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "transactions"}
          onClick={() => updateQueryParam("tab", "transactions")}
          className={`px-3.5 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer ${
            activeTab === "transactions"
              ? "border-primary text-primary font-semibold"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Transaksi
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "accounts"}
          onClick={() => updateQueryParam("tab", "accounts")}
          className={`px-3.5 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer ${
            activeTab === "accounts"
              ? "border-primary text-primary font-semibold"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Kas &amp; Rekening ({accounts.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "periods"}
          onClick={() => updateQueryParam("tab", "periods")}
          className={`px-3.5 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer ${
            activeTab === "periods"
              ? "border-primary text-primary font-semibold"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Periode &amp; Laporan ({periods.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "share"}
          onClick={() => updateQueryParam("tab", "share")}
          className={`px-3.5 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer ${
            activeTab === "share"
              ? "border-primary text-primary font-semibold"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Tautan Berbagi ({shareLinks.length})
        </button>
      </div>

      {activeTab === "transactions" ? (
        <div className="space-y-4">
          <SearchToolbar
            searchValue={searchQuery}
            onSearchChange={(val) => updateQueryParam("search", val || null)}
            searchPlaceholder="Cari keterangan, nomor transaksi, atau kas..."
            filterCount={
              (typeFilter !== "ALL" ? 1 : 0) + (statusFilter !== "ALL" ? 1 : 0)
            }
            onResetAll={() => {
              updateQueryParam("type", null);
              updateQueryParam("status", null);
              updateQueryParam("search", null);
            }}
            desktopFilters={
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter jenis transaksi"
                  value={typeFilter}
                  onChange={(e) => updateQueryParam("type", e.target.value)}
                  className="h-9 rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus-ring"
                >
                  <option value="ALL">Semua jenis</option>
                  <option value="INCOME">Pemasukan</option>
                  <option value="EXPENSE">Pengeluaran</option>
                  <option value="TRANSFER">Transfer antarkas</option>
                </select>
                <select
                  aria-label="Filter status transaksi"
                  value={statusFilter}
                  onChange={(e) => updateQueryParam("status", e.target.value)}
                  className="h-9 rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus-ring"
                >
                  <option value="ALL">Semua status</option>
                  <option value="RECORDED">Menunggu verifikasi</option>
                  <option value="VERIFIED">Terverifikasi</option>
                  <option value="VOIDED">Dibatalkan</option>
                </select>
              </div>
            }
            mobileFilterContent={
              <div className="space-y-3">
                <select
                  aria-label="Filter jenis transaksi"
                  value={typeFilter}
                  onChange={(e) => updateQueryParam("type", e.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-ring"
                >
                  <option value="ALL">Semua jenis</option>
                  <option value="INCOME">Pemasukan</option>
                  <option value="EXPENSE">Pengeluaran</option>
                  <option value="TRANSFER">Transfer antarkas</option>
                </select>
                <select
                  aria-label="Filter status transaksi"
                  value={statusFilter}
                  onChange={(e) => updateQueryParam("status", e.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-ring"
                >
                  <option value="ALL">Semua status</option>
                  <option value="RECORDED">Menunggu verifikasi</option>
                  <option value="VERIFIED">Terverifikasi</option>
                  <option value="VOIDED">Dibatalkan</option>
                </select>
              </div>
            }
          />

          <DataTable
            columns={columns}
            data={filteredTransactions}
            getRowKey={(row) => row.id}
            caption="Daftar transaksi keuangan"
            emptyState={
              <div className="py-10 text-center space-y-2">
                <p className="text-sm font-medium text-foreground">
                  Belum ada transaksi keuangan yang tercatat.
                </p>
                <p className="text-xs text-muted-foreground">
                  {accounts.length === 0
                    ? "Tambahkan minimal satu kas atau rekening terlebih dahulu sebelum mencatat transaksi."
                    : "Ini normal untuk unit baru. Mulai dengan menekan tombol Catat transaksi."}
                </p>
              </div>
            }
            renderMobileRow={(row) => {
              const meta =
                FINANCE_TRANSACTION_STATUS_META[
                  row.status as FinanceTransactionStatus
                ];
              return (
                <MobileCardList
                  title={row.description}
                  badge={<Badge variant={meta.tone}>{meta.label}</Badge>}
                  primaryMeta={`${row.transactionDate} · ${formatIdr(row.amount)}`}
                  secondaryMeta={`${FINANCE_TRANSACTION_TYPE_LABELS[row.transactionType]} · ${row.accountName}`}
                  action={
                    permissions.canVerifyTransaction &&
                    row.status === "RECORDED" &&
                    row.createdBy !== currentUserId ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleVerify(row.id)}
                      >
                        Verifikasi
                      </Button>
                    ) : undefined
                  }
                />
              );
            }}
          />
        </div>
      ) : activeTab === "accounts" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {accounts.length === 0 ? (
            <div className="col-span-full rounded-lg border border-border bg-surface p-8 text-center space-y-2">
              <Wallet className="h-6 w-6 mx-auto text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">
                Belum ada kas atau rekening yang terdaftar.
              </p>
              <p className="text-xs text-muted-foreground">
                Tambahkan kas tunai atau rekening bank yayasan agar transaksi
                keuangan dapat dicatat secara terstruktur.
              </p>
            </div>
          ) : (
            accounts.map((acc) => (
              <div
                key={acc.id}
                className="rounded-lg border border-border bg-surface p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {acc.code} · {FINANCE_ACCOUNT_TYPE_LABELS[acc.accountType]}
                    </p>
                    <h3 className="text-sm font-semibold text-foreground">
                      {acc.name}
                    </h3>
                  </div>
                  <Badge variant={acc.active ? "success" : "neutral"}>
                    {acc.active ? "Aktif" : "Nonaktif"}
                  </Badge>
                </div>
                <div className="pt-2 border-t border-border flex items-baseline justify-between">
                  <span className="text-xs text-muted-foreground">
                    Saldo saat ini
                  </span>
                  <span className="text-base font-semibold tabular-nums text-foreground">
                    {formatIdr(acc.currentBalance)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      ) : activeTab === "periods" ? (
        <FinancePeriodsTab
          periods={periods}
          canClosePeriod={permissions.canClosePeriod}
          onOpenCreateDialog={() => setPeriodDialogOpen(true)}
          onClosePeriod={async (periodId) => {
            const res = await closeFinancePeriodAction(periodId);
            if (!res.success) {
              setFeedback({ tone: "danger", message: res.error.message });
              return;
            }
            setFeedback({
              tone: "success",
              message: SUCCESS_MESSAGES.financePeriodClosed,
            });
            router.refresh();
          }}
          onSubmitToGovernance={async (periodId) => {
            const res = await submitFinancePeriodToGovernanceAction(
              periodId,
              "PUBLIC"
            );
            if (!res.success) {
              setFeedback({ tone: "danger", message: res.error.message });
              return;
            }
            setFeedback({
              tone: "success",
              message:
                "Laporan keuangan diajukan ke Tata Kelola untuk peninjauan.",
            });
            router.refresh();
          }}
          onCreatePublicationDraft={async (periodId) => {
            const res =
              await createPublicationDraftFromFinancePeriodAction(periodId);
            if (!res.success) {
              setFeedback({ tone: "danger", message: res.error.message });
              return;
            }
            setFeedback({
              tone: "success",
              message: "Draf kabar transparansi dibuat di modul Publikasi.",
            });
            router.refresh();
          }}
        />
      ) : (
        <FinanceShareLinksTab
          shareLinks={shareLinks}
          closedPeriods={periods.filter((p) => p.status === "CLOSED")}
          createdTokenUrl={createdTokenUrl}
          canManageShare={permissions.canManageShare}
          onOpenCreateDialog={() => setShareDialogOpen(true)}
          onRevokeLink={async (id) => {
            const res = await revokeFinanceShareLinkAction(id);
            if (!res.success) {
              setFeedback({ tone: "danger", message: res.error.message });
              return;
            }
            setFeedback({
              tone: "success",
              message: "Akses tautan berbagi berhasil dicabut.",
            });
            router.refresh();
          }}
        />
      )}

      <FinanceTransactionDialog
        open={txDialogOpen}
        onOpenChange={setTxDialogOpen}
        accounts={accounts}
        categories={categories}
        onSubmit={async (values) => {
          const res = await recordFinanceTransactionAction(values);
          if (res.success) {
            setFeedback({
              tone: "success",
              message: SUCCESS_MESSAGES.financeTransactionRecorded,
            });
            router.refresh();
          }
          return res;
        }}
      />

      <FinanceAccountDialog
        open={accountDialogOpen}
        onOpenChange={setAccountDialogOpen}
        onSubmit={async (values) => {
          const res = await createFinanceAccountAction(values);
          if (res.success) {
            setFeedback({
              tone: "success",
              message: SUCCESS_MESSAGES.changesSaved,
            });
            router.refresh();
          }
          return res;
        }}
      />

      <FinanceCategoryDialog
        open={categoryDialogOpen}
        onOpenChange={setCategoryDialogOpen}
        onSubmit={async (values) => {
          const res = await createFinanceCategoryAction(values);
          if (res.success) {
            setFeedback({
              tone: "success",
              message: SUCCESS_MESSAGES.changesSaved,
            });
            router.refresh();
          }
          return res;
        }}
      />

      <FinanceVoidDialog
        transaction={voidTarget}
        onClose={() => setVoidTarget(null)}
        onSubmit={async (values) => {
          const res = await voidFinanceTransactionAction(values);
          if (res.success) {
            setFeedback({
              tone: "success",
              message: SUCCESS_MESSAGES.financeTransactionVoided,
            });
            router.refresh();
          }
          return res;
        }}
      />

      <FinancePeriodDialog
        open={periodDialogOpen}
        onOpenChange={setPeriodDialogOpen}
        onSubmit={async (values) => {
          const res = await createFinancePeriodAction(values);
          if (res.success) {
            setFeedback({
              tone: "success",
              message: SUCCESS_MESSAGES.changesSaved,
            });
            router.refresh();
          }
          return res;
        }}
      />

      <FinanceShareLinkDialog
        open={shareDialogOpen}
        onOpenChange={setShareDialogOpen}
        closedPeriods={periods.filter((p) => p.status === "CLOSED")}
        onSubmit={async (values) => {
          const res = await createFinanceShareLinkAction(values);
          if (res.success) {
            const origin =
              typeof window !== "undefined" ? window.location.origin : "";
            setCreatedTokenUrl(
              `${origin}/berbagi/keuangan/${res.data.rawToken}`
            );
            setFeedback({
              tone: "success",
              message: SUCCESS_MESSAGES.financeShareLinkCreated,
            });
            router.refresh();
          }
          return res;
        }}
      />
    </div>
  );
}

