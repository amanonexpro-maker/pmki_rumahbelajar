import type { FinancePeriodSnapshot } from "@/db/schema/finance/finance-periods";
import type { DataClassification } from "@/server/permissions";

export type FinanceAccountTypeCode = "CASH" | "BANK" | "EWALLET";
export type FinanceTransactionTypeCode = "INCOME" | "EXPENSE" | "TRANSFER";
export type FinanceTransactionStatusCode =
  | "DRAFT"
  | "RECORDED"
  | "VERIFIED"
  | "VOIDED";
export type FinancePeriodStatusCode = "OPEN" | "CLOSED";

export const FINANCE_ACCOUNT_TYPE_LABELS: Record<
  FinanceAccountTypeCode,
  string
> = {
  CASH: "Kas tunai",
  BANK: "Rekening bank",
  EWALLET: "Dompet digital",
};

export const FINANCE_TRANSACTION_TYPE_LABELS: Record<
  FinanceTransactionTypeCode,
  string
> = {
  INCOME: "Pemasukan",
  EXPENSE: "Pengeluaran",
  TRANSFER: "Transfer antarkas",
};

export interface FinanceAccountDTO {
  id: string;
  organizationId: string;
  serviceUnitId: string;
  code: string;
  name: string;
  accountType: FinanceAccountTypeCode;
  accountNumberMasked: string | null;
  openingBalance: number;
  currentBalance: number;
  active: boolean;
  createdAt: string;
}

export interface FinanceCategoryDTO {
  id: string;
  organizationId: string;
  serviceUnitId: string;
  code: string;
  name: string;
  transactionType: FinanceTransactionTypeCode;
  description: string | null;
  publicLabel: string | null;
  active: boolean;
}

export interface FinanceTransactionDTO {
  id: string;
  organizationId: string;
  serviceUnitId: string;
  programId: string | null;
  periodId: string | null;
  transactionNumber: string;
  transactionType: FinanceTransactionTypeCode;
  status: FinanceTransactionStatusCode;
  transactionDate: string;
  amount: number;
  accountId: string;
  accountName: string;
  destinationAccountId: string | null;
  destinationAccountName: string | null;
  categoryId: string | null;
  categoryName: string | null;
  counterpartyName: string | null;
  counterpartyAnonymous: boolean;
  description: string;
  classification: DataClassification;
  receiptMediaId: string | null;
  createdBy: string | null;
  verifiedBy: string | null;
  verifiedAt: string | null;
  voidedBy: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  createdAt: string;
}

export interface FinancePeriodDTO {
  id: string;
  organizationId: string;
  serviceUnitId: string;
  code: string;
  title: string;
  periodStart: string;
  periodEnd: string;
  status: FinancePeriodStatusCode;
  totalIncome: number;
  totalExpense: number;
  closingBalance: number;
  snapshot: FinancePeriodSnapshot | null;
  closedBy: string | null;
  closedAt: string | null;
  reportId: string | null;
  publicationId: string | null;
  notes: string | null;
  createdAt: string;
}

export interface FinanceShareLinkDTO {
  id: string;
  organizationId: string;
  serviceUnitId: string;
  periodId: string;
  periodTitle: string;
  programId: string | null;
  title: string;
  recipientLabel: string | null;
  classification: DataClassification;
  expiresAt: string | null;
  revokedAt: string | null;
  accessCount: number;
  lastAccessedAt: string | null;
  createdAt: string;
}

export interface FinanceWorkspaceSummaryDTO {
  totalIncome: number;
  totalExpense: number;
  pendingVerifyCount: number;
}

export interface PublicTransparencyPeriodDTO {
  periodId: string;
  code: string;
  title: string;
  periodStart: string;
  periodEnd: string;
  approvedAt: string | null;
  publicationSlug: string | null;
  snapshot: FinancePeriodSnapshot;
}

export interface SharedFinanceReportDTO {
  shareTitle: string;
  recipientLabel: string | null;
  periodTitle: string;
  periodStart: string;
  periodEnd: string;
  snapshot: FinancePeriodSnapshot;
  highlights: Array<{
    transactionDate: string;
    transactionType: "INCOME" | "EXPENSE";
    categoryLabel: string;
    amount: number;
    description: string;
  }>;
}

