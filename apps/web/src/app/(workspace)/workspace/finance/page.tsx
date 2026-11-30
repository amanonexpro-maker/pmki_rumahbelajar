import type { Metadata } from "next";
import {
  FinanceWorkspaceClient,
  listFinanceAccountsForWorkspace,
  listFinanceCategoriesForWorkspace,
  listFinancePeriodsForWorkspace,
  listFinanceShareLinksForWorkspace,
  listFinanceTransactionsForWorkspace,
} from "@/features/finance";
import { requireSession } from "@/server/auth/session";
import { can } from "@/server/permissions";

export const metadata: Metadata = {
  title: "Keuangan | PMKI",
  description:
    "Pencatatan transaksi pemasukan, pengeluaran, dan kas/rekening Rumah Belajar PMKI.",
};

interface FinancePageProps {
  searchParams: Promise<{
    tab?: string;
  }>;
}

export default async function FinanceWorkspacePage({
  searchParams,
}: FinancePageProps) {
  const session = await requireSession();
  const params = await searchParams;

  const [accountsRes, categoriesRes, transactionsRes, periodsRes, shareLinksRes] =
    await Promise.all([
      listFinanceAccountsForWorkspace(session),
      listFinanceCategoriesForWorkspace(session),
      listFinanceTransactionsForWorkspace(session),
      listFinancePeriodsForWorkspace(session),
      listFinanceShareLinksForWorkspace(session),
    ]);

  const initialTab =
    params.tab === "accounts"
      ? "accounts"
      : params.tab === "periods"
        ? "periods"
        : params.tab === "share"
          ? "share"
          : "transactions";

  return (
    <FinanceWorkspaceClient
      currentUserId={session.id}
      initialTab={initialTab}
      accounts={accountsRes.success ? accountsRes.data : []}
      categories={categoriesRes.success ? categoriesRes.data : []}
      transactions={transactionsRes.success ? transactionsRes.data : []}
      periods={periodsRes.success ? periodsRes.data : []}
      shareLinks={shareLinksRes.success ? shareLinksRes.data : []}
      permissions={{
        canManageAccount: can(session, "finance.account.manage"),
        canCreateTransaction: can(session, "finance.transaction.create"),
        canVerifyTransaction: can(session, "finance.transaction.verify"),
        canVoidTransaction: can(session, "finance.transaction.void"),
        canClosePeriod: can(session, "finance.period.close"),
        canManageShare: can(session, "finance.share.manage"),
      }}
    />
  );
}

