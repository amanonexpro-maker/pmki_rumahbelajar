import { createHash, randomBytes } from "node:crypto";
import { recordDomainAuditEvent } from "@/features/audit";
import { createGovernanceReport } from "@/features/governance";
import { createPublicationDraft } from "@/features/publishing";
import type {
  FinanceAccountRow,
  FinanceCategoryRow,
  FinancePeriodRow,
  FinancePeriodSnapshot,
  FinanceTransactionRow,
} from "@/db/schema";
import { getHumanErrorMessage } from "@/lib/messages";
import type { SessionUser } from "@/server/auth/session";
import { fail, ok, type ActionResult } from "@/server/contracts/result";
import {
  authorizeCloseFinancePeriod,
  authorizeCreateFinanceTransaction,
  authorizeManageFinanceAccount,
  authorizeManageFinanceShareLink,
  authorizeReadFinance,
  authorizeVerifyFinanceTransactionWithSoD,
  authorizeVoidFinanceTransaction,
} from "../permissions/finance-policy";
import {
  closeFinancePeriodById,
  findApprovedPublicTransparencyPeriods,
  findFinanceAccountById,
  findFinanceAccountsByUnitIds,
  findFinanceCategoriesByUnitIds,
  findFinanceCategoryById,
  findFinancePeriodById,
  findFinancePeriodsByUnitIds,
  findFinanceShareLinkById,
  findFinanceShareLinkByTokenHash,
  findFinanceShareLinksByUnitIds,
  findFinanceTransactionById,
  findFinanceTransactionSummaryByUnitIds,
  findFinanceTransactionsByUnitIds,
  findFinanceTransactionsInDateRange,
  incrementShareLinkAccess,
  insertFinanceAccount,
  insertFinanceCategory,
  insertFinancePeriod,
  insertFinanceShareLink,
  insertFinanceTransaction,
  linkFinancePeriodPublication,
  linkFinancePeriodReport,
  revokeFinanceShareLinkById,
  updateFinanceTransactionVerification,
  updateFinanceTransactionVoided,
} from "../repositories/finance-repository";
import type {
  FinanceAccountDTO,
  FinanceCategoryDTO,
  FinancePeriodDTO,
  FinanceShareLinkDTO,
  FinanceTransactionDTO,
  FinanceWorkspaceSummaryDTO,
  PublicTransparencyPeriodDTO,
  SharedFinanceReportDTO,
} from "../types/finance-types";
import {
  createFinanceAccountSchema,
  createFinanceCategorySchema,
  createFinancePeriodSchema,
  createFinanceShareLinkSchema,
  createFinanceTransactionSchema,
  voidFinanceTransactionSchema,
  type CreateFinanceAccountInput,
  type CreateFinanceCategoryInput,
  type CreateFinancePeriodInput,
  type CreateFinanceShareLinkInput,
  type CreateFinanceTransactionInput,
  type VoidFinanceTransactionInput,
} from "../validators/finance-validator";

export function hashShareToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

function resolveMembershipTarget(
  user: SessionUser,
  requestedUnitId?: string
): { organizationId: string; serviceUnitId: string } | null {
  const match = requestedUnitId
    ? user.memberships.find((m) => m.serviceUnitId === requestedUnitId)
    : user.memberships[0];
  if (!match) return null;
  return {
    organizationId: match.organizationId,
    serviceUnitId: match.serviceUnitId,
  };
}

/**
 * Pure multi-cash balance calculator.
 * Excludes DRAFT and VOIDED transactions; TRANSFER moves funds from source to destination.
 */
export function computeAccountBalances(
  accounts: Pick<FinanceAccountRow, "id" | "openingBalance">[],
  transactions: Pick<
    FinanceTransactionRow,
    "transactionType" | "status" | "amount" | "accountId" | "destinationAccountId"
  >[]
): Map<string, number> {
  const balances = new Map<string, number>();
  for (const account of accounts) {
    balances.set(account.id, account.openingBalance);
  }

  for (const tx of transactions) {
    if (tx.status !== "RECORDED" && tx.status !== "VERIFIED") continue;
    if (tx.transactionType === "INCOME") {
      balances.set(tx.accountId, (balances.get(tx.accountId) ?? 0) + tx.amount);
    } else if (tx.transactionType === "EXPENSE") {
      balances.set(tx.accountId, (balances.get(tx.accountId) ?? 0) - tx.amount);
    } else if (tx.transactionType === "TRANSFER" && tx.destinationAccountId) {
      balances.set(tx.accountId, (balances.get(tx.accountId) ?? 0) - tx.amount);
      balances.set(
        tx.destinationAccountId,
        (balances.get(tx.destinationAccountId) ?? 0) + tx.amount
      );
    }
  }

  return balances;
}

/**
 * Pure period snapshot builder.
 * CRITICAL: TRANSFER transactions are excluded from totalIncome and totalExpense
 * so internal cash movements never cause double counting in public transparency.
 */
export function computePeriodSnapshot(params: {
  accounts: Pick<
    FinanceAccountRow,
    "id" | "name" | "accountType" | "openingBalance"
  >[];
  categories: Pick<FinanceCategoryRow, "id" | "name" | "publicLabel">[];
  transactions: Pick<
    FinanceTransactionRow,
    | "transactionType"
    | "status"
    | "amount"
    | "accountId"
    | "destinationAccountId"
    | "categoryId"
  >[];
}): FinancePeriodSnapshot {
  const categoryMap = new Map(params.categories.map((c) => [c.id, c]));
  const incomeGroups = new Map<string, { categoryId: string | null; label: string; total: number }>();
  const expenseGroups = new Map<string, { categoryId: string | null; label: string; total: number }>();

  let totalIncome = 0;
  let totalExpense = 0;
  let transactionCount = 0;

  for (const tx of params.transactions) {
    if (tx.status !== "RECORDED" && tx.status !== "VERIFIED") continue;
    transactionCount += 1;

    if (tx.transactionType === "TRANSFER") continue;

    const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;
    const label = cat?.publicLabel ?? cat?.name ?? "Lainnya";
    const key = tx.categoryId ?? "uncategorized";

    if (tx.transactionType === "INCOME") {
      totalIncome += tx.amount;
      const existing = incomeGroups.get(key) ?? {
        categoryId: tx.categoryId,
        label,
        total: 0,
      };
      existing.total += tx.amount;
      incomeGroups.set(key, existing);
    } else if (tx.transactionType === "EXPENSE") {
      totalExpense += tx.amount;
      const existing = expenseGroups.get(key) ?? {
        categoryId: tx.categoryId,
        label,
        total: 0,
      };
      existing.total += tx.amount;
      expenseGroups.set(key, existing);
    }
  }

  const balances = computeAccountBalances(params.accounts, params.transactions);
  let openingBalanceTotal = 0;
  let closingBalanceTotal = 0;

  const accountBalances = params.accounts.map((acc) => {
    const closing = balances.get(acc.id) ?? acc.openingBalance;
    openingBalanceTotal += acc.openingBalance;
    closingBalanceTotal += closing;
    return {
      accountId: acc.id,
      name: acc.name,
      accountType: acc.accountType,
      closingBalance: closing,
    };
  });

  return {
    totalIncome,
    totalExpense,
    netBalanceChange: totalIncome - totalExpense,
    openingBalanceTotal,
    closingBalanceTotal,
    incomeByCategory: Array.from(incomeGroups.values()).sort(
      (a, b) => b.total - a.total
    ),
    expenseByCategory: Array.from(expenseGroups.values()).sort(
      (a, b) => b.total - a.total
    ),
    accountBalances,
    transactionCount,
  };
}

function toAccountDTO(
  row: FinanceAccountRow,
  currentBalance: number
): FinanceAccountDTO {
  return {
    id: row.id,
    organizationId: row.organizationId,
    serviceUnitId: row.serviceUnitId,
    code: row.code,
    name: row.name,
    accountType: row.accountType,
    accountNumberMasked: row.accountNumberMasked,
    openingBalance: row.openingBalance,
    currentBalance,
    active: row.active,
    createdAt: row.createdAt.toISOString(),
  };
}

function toPeriodDTO(row: FinancePeriodRow): FinancePeriodDTO {
  return {
    id: row.id,
    organizationId: row.organizationId,
    serviceUnitId: row.serviceUnitId,
    code: row.code,
    title: row.title,
    periodStart: row.periodStart,
    periodEnd: row.periodEnd,
    status: row.status,
    totalIncome: row.totalIncome,
    totalExpense: row.totalExpense,
    closingBalance: row.closingBalance,
    snapshot: row.snapshot,
    closedBy: row.closedBy,
    closedAt: row.closedAt ? row.closedAt.toISOString() : null,
    reportId: row.reportId,
    publicationId: row.publicationId,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function createFinanceAccount(
  user: SessionUser | null | undefined,
  rawInput: CreateFinanceAccountInput
): Promise<ActionResult<FinanceAccountDTO>> {
  const parsed = createFinanceAccountSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ?? getHumanErrorMessage("VALIDATION_FAILED")
    );
  }
  if (!user) return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));

  const target = resolveMembershipTarget(user, parsed.data.serviceUnitId);
  if (!target) return fail("SCOPE_DENIED", getHumanErrorMessage("SCOPE_DENIED"));

  const authz = authorizeManageFinanceAccount(user, target.serviceUnitId);
  if (!authz.success) return authz;

  const inserted = await insertFinanceAccount({
    organizationId: target.organizationId,
    serviceUnitId: target.serviceUnitId,
    code: parsed.data.code.toUpperCase(),
    name: parsed.data.name,
    accountType: parsed.data.accountType,
    accountNumberMasked: parsed.data.accountNumberMasked ?? null,
    openingBalance: parsed.data.openingBalance,
    active: true,
    createdBy: user.id,
    updatedBy: user.id,
  });

  await recordDomainAuditEvent({
    name: "FinanceAccountCreated",
    organizationId: target.organizationId,
    serviceUnitId: target.serviceUnitId,
    actorId: user.id,
    entityType: "finance_account",
    entityId: inserted.id,
    description: `Menambahkan kas/rekening ${inserted.name}.`,
  });

  return ok(toAccountDTO(inserted, inserted.openingBalance));
}

export async function createFinanceCategory(
  user: SessionUser | null | undefined,
  rawInput: CreateFinanceCategoryInput
): Promise<ActionResult<FinanceCategoryDTO>> {
  const parsed = createFinanceCategorySchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ?? getHumanErrorMessage("VALIDATION_FAILED")
    );
  }
  if (!user) return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));

  const target = resolveMembershipTarget(user, parsed.data.serviceUnitId);
  if (!target) return fail("SCOPE_DENIED", getHumanErrorMessage("SCOPE_DENIED"));

  const authz = authorizeManageFinanceAccount(user, target.serviceUnitId);
  if (!authz.success) return authz;

  const inserted = await insertFinanceCategory({
    organizationId: target.organizationId,
    serviceUnitId: target.serviceUnitId,
    code: parsed.data.code.toUpperCase(),
    name: parsed.data.name,
    transactionType: parsed.data.transactionType,
    description: parsed.data.description ?? null,
    publicLabel: parsed.data.publicLabel ?? null,
    active: true,
    createdBy: user.id,
    updatedBy: user.id,
  });

  return ok({
    id: inserted.id,
    organizationId: inserted.organizationId,
    serviceUnitId: inserted.serviceUnitId,
    code: inserted.code,
    name: inserted.name,
    transactionType: inserted.transactionType,
    description: inserted.description,
    publicLabel: inserted.publicLabel,
    active: inserted.active,
  });
}

export async function listFinanceAccountsForWorkspace(
  user: SessionUser | null | undefined
): Promise<ActionResult<FinanceAccountDTO[]>> {
  const authz = authorizeReadFinance(user);
  if (!authz.success) return authz;
  if (!user) return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));

  const unitIds = user.memberships.map((m) => m.serviceUnitId);
  const [accounts, transactions] = await Promise.all([
    findFinanceAccountsByUnitIds(unitIds),
    findFinanceTransactionsByUnitIds(unitIds, 1000),
  ]);
  const balances = computeAccountBalances(accounts, transactions);

  return ok(
    accounts.map((acc) =>
      toAccountDTO(acc, balances.get(acc.id) ?? acc.openingBalance)
    )
  );
}

export async function listFinanceCategoriesForWorkspace(
  user: SessionUser | null | undefined
): Promise<ActionResult<FinanceCategoryDTO[]>> {
  const authz = authorizeReadFinance(user);
  if (!authz.success) return authz;
  if (!user) return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));

  const unitIds = user.memberships.map((m) => m.serviceUnitId);
  const categories = await findFinanceCategoriesByUnitIds(unitIds);
  return ok(
    categories.map((c) => ({
      id: c.id,
      organizationId: c.organizationId,
      serviceUnitId: c.serviceUnitId,
      code: c.code,
      name: c.name,
      transactionType: c.transactionType,
      description: c.description,
      publicLabel: c.publicLabel,
      active: c.active,
    }))
  );
}

export async function recordFinanceTransaction(
  user: SessionUser | null | undefined,
  rawInput: CreateFinanceTransactionInput
): Promise<ActionResult<FinanceTransactionDTO>> {
  const parsed = createFinanceTransactionSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ?? getHumanErrorMessage("VALIDATION_FAILED")
    );
  }
  if (!user) return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));

  const target = resolveMembershipTarget(user, parsed.data.serviceUnitId);
  if (!target) return fail("SCOPE_DENIED", getHumanErrorMessage("SCOPE_DENIED"));

  const authz = authorizeCreateFinanceTransaction(user, target.serviceUnitId);
  if (!authz.success) return authz;

  const sourceAccount = await findFinanceAccountById(parsed.data.accountId);
  if (!sourceAccount || sourceAccount.serviceUnitId !== target.serviceUnitId) {
    return fail("RESOURCE_NOT_FOUND", "Kas/rekening sumber tidak ditemukan.");
  }

  let destinationAccount: FinanceAccountRow | null = null;
  if (parsed.data.destinationAccountId) {
    destinationAccount = await findFinanceAccountById(
      parsed.data.destinationAccountId
    );
    if (
      !destinationAccount ||
      destinationAccount.serviceUnitId !== target.serviceUnitId
    ) {
      return fail("RESOURCE_NOT_FOUND", "Kas/rekening tujuan tidak ditemukan.");
    }
  }

  let category: FinanceCategoryRow | null = null;
  if (parsed.data.categoryId) {
    category = await findFinanceCategoryById(parsed.data.categoryId);
    if (!category || category.serviceUnitId !== target.serviceUnitId) {
      return fail("RESOURCE_NOT_FOUND", "Kategori keuangan tidak ditemukan.");
    }
    if (category.transactionType !== parsed.data.transactionType) {
      return fail(
        "VALIDATION_FAILED",
        "Kategori tidak sesuai dengan jenis transaksi."
      );
    }
  }

  if (parsed.data.periodId) {
    const period = await findFinancePeriodById(parsed.data.periodId);
    if (!period || period.serviceUnitId !== target.serviceUnitId) {
      return fail("RESOURCE_NOT_FOUND", "Periode keuangan tidak ditemukan.");
    }
    if (period.status === "CLOSED") {
      return fail(
        "RESOURCE_CONFLICT",
        "Periode keuangan sudah tutup buku dan tidak dapat menerima transaksi baru."
      );
    }
  }

  const txNumber = `TRX-${parsed.data.transactionDate.replaceAll("-", "")}-${randomBytes(2).toString("hex").toUpperCase()}`;
  const inserted = await insertFinanceTransaction({
    organizationId: target.organizationId,
    serviceUnitId: target.serviceUnitId,
    programId: parsed.data.programId ?? null,
    periodId: parsed.data.periodId ?? null,
    transactionNumber: txNumber,
    transactionType: parsed.data.transactionType,
    status: parsed.data.saveAsDraft ? "DRAFT" : "RECORDED",
    transactionDate: parsed.data.transactionDate,
    amount: parsed.data.amount,
    accountId: sourceAccount.id,
    destinationAccountId: destinationAccount?.id ?? null,
    categoryId: category?.id ?? null,
    counterpartyName: parsed.data.counterpartyName ?? null,
    counterpartyAnonymous: parsed.data.counterpartyAnonymous,
    description: parsed.data.description,
    classification: parsed.data.classification,
    receiptMediaId: parsed.data.receiptMediaId ?? null,
    createdBy: user.id,
    updatedBy: user.id,
  });

  await recordDomainAuditEvent({
    name: "FinanceTransactionRecorded",
    organizationId: target.organizationId,
    serviceUnitId: target.serviceUnitId,
    actorId: user.id,
    entityType: "finance_transaction",
    entityId: inserted.id,
    description: `Mencatat transaksi ${inserted.transactionNumber} (${inserted.transactionType}) sebesar Rp${inserted.amount}.`,
  });

  return ok({
    id: inserted.id,
    organizationId: inserted.organizationId,
    serviceUnitId: inserted.serviceUnitId,
    programId: inserted.programId,
    periodId: inserted.periodId,
    transactionNumber: inserted.transactionNumber,
    transactionType: inserted.transactionType,
    status: inserted.status,
    transactionDate: inserted.transactionDate,
    amount: inserted.amount,
    accountId: inserted.accountId,
    accountName: sourceAccount.name,
    destinationAccountId: inserted.destinationAccountId,
    destinationAccountName: destinationAccount?.name ?? null,
    categoryId: inserted.categoryId,
    categoryName: category?.name ?? null,
    counterpartyName: inserted.counterpartyName,
    counterpartyAnonymous: inserted.counterpartyAnonymous,
    description: inserted.description,
    classification: inserted.classification,
    receiptMediaId: inserted.receiptMediaId,
    createdBy: inserted.createdBy,
    verifiedBy: inserted.verifiedBy,
    verifiedAt: inserted.verifiedAt ? inserted.verifiedAt.toISOString() : null,
    voidedBy: inserted.voidedBy,
    voidedAt: inserted.voidedAt ? inserted.voidedAt.toISOString() : null,
    voidReason: inserted.voidReason,
    createdAt: inserted.createdAt.toISOString(),
  });
}

export async function verifyFinanceTransaction(
  user: SessionUser | null | undefined,
  transactionId: string
): Promise<ActionResult<{ id: string; status: "VERIFIED" }>> {
  if (!user) return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));
  const existing = await findFinanceTransactionById(transactionId);
  if (!existing) {
    return fail("RESOURCE_NOT_FOUND", getHumanErrorMessage("RESOURCE_NOT_FOUND"));
  }

  const authz = authorizeVerifyFinanceTransactionWithSoD(
    user,
    existing.serviceUnitId,
    existing.createdBy
  );
  if (!authz.success) return authz;

  if (existing.status !== "RECORDED") {
    return fail(
      "RESOURCE_CONFLICT",
      "Hanya transaksi berstatus menunggu verifikasi yang dapat diverifikasi."
    );
  }

  const updated = await updateFinanceTransactionVerification(
    existing.id,
    user.id
  );
  if (!updated) {
    return fail("INTERNAL_ERROR", getHumanErrorMessage("INTERNAL_ERROR"));
  }

  await recordDomainAuditEvent({
    name: "FinanceTransactionVerified",
    organizationId: existing.organizationId,
    serviceUnitId: existing.serviceUnitId,
    actorId: user.id,
    entityType: "finance_transaction",
    entityId: existing.id,
    description: `Memverifikasi transaksi ${existing.transactionNumber}.`,
  });

  return ok({ id: updated.id, status: "VERIFIED" });
}

export async function voidFinanceTransaction(
  user: SessionUser | null | undefined,
  rawInput: VoidFinanceTransactionInput
): Promise<ActionResult<{ id: string; status: "VOIDED" }>> {
  const parsed = voidFinanceTransactionSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ?? getHumanErrorMessage("VALIDATION_FAILED")
    );
  }
  if (!user) return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));

  const existing = await findFinanceTransactionById(parsed.data.transactionId);
  if (!existing) {
    return fail("RESOURCE_NOT_FOUND", getHumanErrorMessage("RESOURCE_NOT_FOUND"));
  }

  const authz = authorizeVoidFinanceTransaction(user, existing.serviceUnitId);
  if (!authz.success) return authz;

  if (existing.status === "VOIDED") {
    return fail("RESOURCE_CONFLICT", "Transaksi sudah pernah dibatalkan.");
  }

  if (existing.periodId) {
    const period = await findFinancePeriodById(existing.periodId);
    if (period?.status === "CLOSED") {
      return fail(
        "RESOURCE_CONFLICT",
        "Transaksi pada periode yang sudah tutup buku tidak dapat dibatalkan."
      );
    }
  }

  const updated = await updateFinanceTransactionVoided(
    existing.id,
    user.id,
    parsed.data.reason
  );
  if (!updated) {
    return fail("INTERNAL_ERROR", getHumanErrorMessage("INTERNAL_ERROR"));
  }

  await recordDomainAuditEvent({
    name: "FinanceTransactionVoided",
    organizationId: existing.organizationId,
    serviceUnitId: existing.serviceUnitId,
    actorId: user.id,
    entityType: "finance_transaction",
    entityId: existing.id,
    description: `Membatalkan transaksi ${existing.transactionNumber}: ${parsed.data.reason}`,
  });

  return ok({ id: updated.id, status: "VOIDED" });
}

export async function getFinanceWorkspaceSummary(
  user: SessionUser | null | undefined
): Promise<ActionResult<FinanceWorkspaceSummaryDTO>> {
  const authz = authorizeReadFinance(user);
  if (!authz.success) return authz;
  if (!user) return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));

  const unitIds = user.memberships.map((m) => m.serviceUnitId);
  const summary = await findFinanceTransactionSummaryByUnitIds(unitIds);
  return ok(summary);
}

export async function listFinanceTransactionsForWorkspace(
  user: SessionUser | null | undefined
): Promise<ActionResult<FinanceTransactionDTO[]>> {
  const authz = authorizeReadFinance(user);
  if (!authz.success) return authz;
  if (!user) return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));

  const unitIds = user.memberships.map((m) => m.serviceUnitId);
  const [rows, accounts, categories] = await Promise.all([
    findFinanceTransactionsByUnitIds(unitIds),
    findFinanceAccountsByUnitIds(unitIds, true),
    findFinanceCategoriesByUnitIds(unitIds),
  ]);

  const accountNames = new Map(accounts.map((a) => [a.id, a.name]));
  const categoryNames = new Map(categories.map((c) => [c.id, c.name]));

  return ok(
    rows.map((row) => ({
      id: row.id,
      organizationId: row.organizationId,
      serviceUnitId: row.serviceUnitId,
      programId: row.programId,
      periodId: row.periodId,
      transactionNumber: row.transactionNumber,
      transactionType: row.transactionType,
      status: row.status,
      transactionDate: row.transactionDate,
      amount: row.amount,
      accountId: row.accountId,
      accountName: accountNames.get(row.accountId) ?? "-",
      destinationAccountId: row.destinationAccountId,
      destinationAccountName: row.destinationAccountId
        ? accountNames.get(row.destinationAccountId) ?? "-"
        : null,
      categoryId: row.categoryId,
      categoryName: row.categoryId ? categoryNames.get(row.categoryId) ?? "-" : null,
      counterpartyName: row.counterpartyName,
      counterpartyAnonymous: row.counterpartyAnonymous,
      description: row.description,
      classification: row.classification,
      receiptMediaId: row.receiptMediaId,
      createdBy: row.createdBy,
      verifiedBy: row.verifiedBy,
      verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
      voidedBy: row.voidedBy,
      voidedAt: row.voidedAt ? row.voidedAt.toISOString() : null,
      voidReason: row.voidReason,
      createdAt: row.createdAt.toISOString(),
    }))
  );
}

export async function createFinancePeriod(
  user: SessionUser | null | undefined,
  rawInput: CreateFinancePeriodInput
): Promise<ActionResult<FinancePeriodDTO>> {
  const parsed = createFinancePeriodSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ?? getHumanErrorMessage("VALIDATION_FAILED")
    );
  }
  if (!user) return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));

  const target = resolveMembershipTarget(user, parsed.data.serviceUnitId);
  if (!target) return fail("SCOPE_DENIED", getHumanErrorMessage("SCOPE_DENIED"));

  const authz = authorizeCloseFinancePeriod(user, target.serviceUnitId);
  if (!authz.success) return authz;

  const inserted = await insertFinancePeriod({
    organizationId: target.organizationId,
    serviceUnitId: target.serviceUnitId,
    code: parsed.data.code.toUpperCase(),
    title: parsed.data.title,
    periodStart: parsed.data.periodStart,
    periodEnd: parsed.data.periodEnd,
    status: "OPEN",
    notes: parsed.data.notes ?? null,
    createdBy: user.id,
    updatedBy: user.id,
  });

  return ok(toPeriodDTO(inserted));
}

export async function closeFinancePeriod(
  user: SessionUser | null | undefined,
  periodId: string
): Promise<ActionResult<FinancePeriodDTO>> {
  if (!user) return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));
  const period = await findFinancePeriodById(periodId);
  if (!period) {
    return fail("RESOURCE_NOT_FOUND", getHumanErrorMessage("RESOURCE_NOT_FOUND"));
  }

  const authz = authorizeCloseFinancePeriod(user, period.serviceUnitId);
  if (!authz.success) return authz;

  if (period.status === "CLOSED") {
    return fail("RESOURCE_CONFLICT", "Periode keuangan sudah ditutup.");
  }

  const [accounts, categories, transactions] = await Promise.all([
    findFinanceAccountsByUnitIds([period.serviceUnitId], true),
    findFinanceCategoriesByUnitIds([period.serviceUnitId]),
    findFinanceTransactionsInDateRange(
      period.serviceUnitId,
      period.periodStart,
      period.periodEnd
    ),
  ]);

  const snapshot = computePeriodSnapshot({
    accounts,
    categories,
    transactions,
  });

  const updated = await closeFinancePeriodById(period.id, {
    closedBy: user.id,
    totalIncome: snapshot.totalIncome,
    totalExpense: snapshot.totalExpense,
    closingBalance: snapshot.closingBalanceTotal,
    snapshot,
  });

  if (!updated) {
    return fail("INTERNAL_ERROR", getHumanErrorMessage("INTERNAL_ERROR"));
  }

  await recordDomainAuditEvent({
    name: "FinancePeriodClosed",
    organizationId: period.organizationId,
    serviceUnitId: period.serviceUnitId,
    actorId: user.id,
    entityType: "finance_period",
    entityId: period.id,
    description: `Menutup periode keuangan ${period.title} (${period.periodStart} s.d. ${period.periodEnd}).`,
  });

  return ok(toPeriodDTO(updated));
}

export async function listFinancePeriodsForWorkspace(
  user: SessionUser | null | undefined
): Promise<ActionResult<FinancePeriodDTO[]>> {
  const authz = authorizeReadFinance(user);
  if (!authz.success) return authz;
  if (!user) return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));

  const unitIds = user.memberships.map((m) => m.serviceUnitId);
  const rows = await findFinancePeriodsByUnitIds(unitIds);
  return ok(rows.map(toPeriodDTO));
}

export async function createFinanceShareLink(
  user: SessionUser | null | undefined,
  rawInput: CreateFinanceShareLinkInput
): Promise<ActionResult<{ link: FinanceShareLinkDTO; rawToken: string }>> {
  const parsed = createFinanceShareLinkSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ?? getHumanErrorMessage("VALIDATION_FAILED")
    );
  }
  if (!user) return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));

  const period = await findFinancePeriodById(parsed.data.periodId);
  if (!period) {
    return fail("RESOURCE_NOT_FOUND", "Periode keuangan tidak ditemukan.");
  }

  const authz = authorizeManageFinanceShareLink(user, period.serviceUnitId);
  if (!authz.success) return authz;

  if (period.status !== "CLOSED" || !period.snapshot) {
    return fail(
      "RESOURCE_CONFLICT",
      "Periode keuangan harus ditutup terlebih dahulu sebelum dibagikan."
    );
  }

  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = hashShareToken(rawToken);
  const expiresAt = parsed.data.expiresInDays
    ? new Date(Date.now() + parsed.data.expiresInDays * 24 * 60 * 60 * 1000)
    : null;

  const inserted = await insertFinanceShareLink({
    organizationId: period.organizationId,
    serviceUnitId: period.serviceUnitId,
    periodId: period.id,
    programId: parsed.data.programId ?? null,
    title: parsed.data.title,
    recipientLabel: parsed.data.recipientLabel ?? null,
    tokenHash,
    classification: "STAKEHOLDER",
    expiresAt,
    createdBy: user.id,
    updatedBy: user.id,
  });

  await recordDomainAuditEvent({
    name: "FinanceShareLinkCreated",
    organizationId: period.organizationId,
    serviceUnitId: period.serviceUnitId,
    actorId: user.id,
    entityType: "finance_share_link",
    entityId: inserted.id,
    description: `Membuat tautan berbagi keuangan "${inserted.title}" untuk periode ${period.title}.`,
  });

  return ok({
    link: {
      id: inserted.id,
      organizationId: inserted.organizationId,
      serviceUnitId: inserted.serviceUnitId,
      periodId: inserted.periodId,
      periodTitle: period.title,
      programId: inserted.programId,
      title: inserted.title,
      recipientLabel: inserted.recipientLabel,
      classification: inserted.classification,
      expiresAt: inserted.expiresAt ? inserted.expiresAt.toISOString() : null,
      revokedAt: inserted.revokedAt ? inserted.revokedAt.toISOString() : null,
      accessCount: inserted.accessCount,
      lastAccessedAt: inserted.lastAccessedAt
        ? inserted.lastAccessedAt.toISOString()
        : null,
      createdAt: inserted.createdAt.toISOString(),
    },
    rawToken,
  });
}

export async function revokeFinanceShareLink(
  user: SessionUser | null | undefined,
  shareLinkId: string
): Promise<ActionResult<{ id: string }>> {
  if (!user) return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));
  const existing = await findFinanceShareLinkById(shareLinkId);
  if (!existing) {
    return fail("RESOURCE_NOT_FOUND", getHumanErrorMessage("RESOURCE_NOT_FOUND"));
  }

  const authz = authorizeManageFinanceShareLink(user, existing.serviceUnitId);
  if (!authz.success) return authz;

  if (existing.revokedAt) {
    return fail("RESOURCE_CONFLICT", "Tautan berbagi sudah pernah dicabut.");
  }

  await revokeFinanceShareLinkById(existing.id, user.id);
  return ok({ id: existing.id });
}

export async function listFinanceShareLinksForWorkspace(
  user: SessionUser | null | undefined
): Promise<ActionResult<FinanceShareLinkDTO[]>> {
  const authz = authorizeReadFinance(user);
  if (!authz.success) return authz;
  if (!user) return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));

  const unitIds = user.memberships.map((m) => m.serviceUnitId);
  const [links, periods] = await Promise.all([
    findFinanceShareLinksByUnitIds(unitIds),
    findFinancePeriodsByUnitIds(unitIds),
  ]);
  const periodTitles = new Map(periods.map((p) => [p.id, p.title]));

  return ok(
    links.map((l) => ({
      id: l.id,
      organizationId: l.organizationId,
      serviceUnitId: l.serviceUnitId,
      periodId: l.periodId,
      periodTitle: periodTitles.get(l.periodId) ?? "-",
      programId: l.programId,
      title: l.title,
      recipientLabel: l.recipientLabel,
      classification: l.classification,
      expiresAt: l.expiresAt ? l.expiresAt.toISOString() : null,
      revokedAt: l.revokedAt ? l.revokedAt.toISOString() : null,
      accessCount: l.accessCount,
      lastAccessedAt: l.lastAccessedAt ? l.lastAccessedAt.toISOString() : null,
      createdAt: l.createdAt.toISOString(),
    }))
  );
}

export async function resolveSharedFinanceReportByToken(
  rawToken: string
): Promise<ActionResult<SharedFinanceReportDTO>> {
  if (!rawToken || rawToken.trim().length < 16) {
    return fail("RESOURCE_NOT_FOUND", "Tautan berbagi tidak valid.");
  }

  const link = await findFinanceShareLinkByTokenHash(
    hashShareToken(rawToken.trim())
  );
  if (!link) {
    return fail("RESOURCE_NOT_FOUND", "Tautan berbagi tidak ditemukan.");
  }
  if (link.revokedAt) {
    return fail("POLICY_DENIED", "Tautan berbagi ini telah dicabut.");
  }
  if (link.expiresAt && link.expiresAt.getTime() < Date.now()) {
    return fail("POLICY_DENIED", "Masa berlaku tautan berbagi telah berakhir.");
  }

  const period = await findFinancePeriodById(link.periodId);
  if (!period || !period.snapshot) {
    return fail("RESOURCE_NOT_FOUND", "Ringkasan periode tidak tersedia.");
  }

  const [categories, transactions] = await Promise.all([
    findFinanceCategoriesByUnitIds([period.serviceUnitId]),
    findFinanceTransactionsInDateRange(
      period.serviceUnitId,
      period.periodStart,
      period.periodEnd
    ),
  ]);
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const highlights = transactions
    .filter(
      (tx) =>
        tx.transactionType !== "TRANSFER" &&
        (tx.classification === "PUBLIC" || tx.classification === "STAKEHOLDER")
    )
    .slice(0, 50)
    .map((tx) => {
      const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;
      return {
        transactionDate: tx.transactionDate,
        transactionType: tx.transactionType as "INCOME" | "EXPENSE",
        categoryLabel: cat?.publicLabel ?? cat?.name ?? "Lainnya",
        amount: tx.amount,
        description: tx.description,
      };
    });

  await incrementShareLinkAccess(link.id);

  return ok({
    shareTitle: link.title,
    recipientLabel: link.recipientLabel,
    periodTitle: period.title,
    periodStart: period.periodStart,
    periodEnd: period.periodEnd,
    snapshot: period.snapshot,
    highlights,
  });
}

export async function listApprovedPublicTransparencyPeriods(): Promise<
  PublicTransparencyPeriodDTO[]
> {
  const rows = await findApprovedPublicTransparencyPeriods();
  return rows
    .filter((r) => r.period.snapshot !== null)
    .map((r) => ({
      periodId: r.period.id,
      code: r.period.code,
      title: r.period.title,
      periodStart: r.period.periodStart,
      periodEnd: r.period.periodEnd,
      approvedAt: r.reportUpdatedAt ? r.reportUpdatedAt.toISOString() : null,
      publicationSlug: r.publicationSlug ?? null,
      snapshot: r.period.snapshot as FinancePeriodSnapshot,
    }));
}

function formatRupiahPlain(amount: number): string {
  return `Rp${amount.toLocaleString("id-ID")}`;
}

export async function submitFinancePeriodToGovernance(
  user: SessionUser | null | undefined,
  periodId: string,
  classification: "PUBLIC" | "STAKEHOLDER" | "INTERNAL" = "PUBLIC"
): Promise<ActionResult<{ periodId: string; reportId: string }>> {
  if (!user) return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));

  const period = await findFinancePeriodById(periodId);
  if (!period) {
    return fail("RESOURCE_NOT_FOUND", "Periode keuangan tidak ditemukan.");
  }

  const authz = authorizeCloseFinancePeriod(user, period.serviceUnitId);
  if (!authz.success) return authz;

  if (period.status !== "CLOSED" || !period.snapshot) {
    return fail(
      "RESOURCE_CONFLICT",
      "Periode keuangan harus tutup buku sebelum diajukan ke Tata Kelola."
    );
  }
  if (period.reportId) {
    return fail(
      "RESOURCE_CONFLICT",
      "Periode ini sudah memiliki laporan Tata Kelola terkait."
    );
  }

  const snap = period.snapshot;
  const summary = [
    `Laporan keuangan periode ${period.title} (${period.periodStart} s.d. ${period.periodEnd}).`,
    `Total pemasukan: ${formatRupiahPlain(snap.totalIncome)}.`,
    `Total pengeluaran: ${formatRupiahPlain(snap.totalExpense)}.`,
    `Saldo akhir gabungan: ${formatRupiahPlain(snap.closingBalanceTotal)} (${snap.transactionCount} transaksi tercatat/terverifikasi, tidak termasuk mutasi transfer antarkas).`,
  ].join(" ");

  const reportRes = await createGovernanceReport(user, {
    serviceUnitId: period.serviceUnitId,
    title: `Laporan Keuangan ${period.title}`,
    reportType: "FINANCIAL",
    period: period.title,
    periodStart: period.periodStart,
    periodEnd: period.periodEnd,
    summary,
    classification,
  });

  if (!reportRes.success) return reportRes;

  await linkFinancePeriodReport(period.id, reportRes.data.id, user.id);
  return ok({ periodId: period.id, reportId: reportRes.data.id });
}

export async function createPublicationDraftFromFinancePeriod(
  user: SessionUser | null | undefined,
  periodId: string
): Promise<ActionResult<{ periodId: string; publicationId: string }>> {
  if (!user) return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));

  const period = await findFinancePeriodById(periodId);
  if (!period) {
    return fail("RESOURCE_NOT_FOUND", "Periode keuangan tidak ditemukan.");
  }

  const authz = authorizeCloseFinancePeriod(user, period.serviceUnitId);
  if (!authz.success) return authz;

  if (period.status !== "CLOSED" || !period.snapshot) {
    return fail(
      "RESOURCE_CONFLICT",
      "Periode keuangan harus tutup buku sebelum dibuatkan draf publikasi."
    );
  }
  if (period.publicationId) {
    return fail(
      "RESOURCE_CONFLICT",
      "Periode ini sudah memiliki publikasi terkait."
    );
  }

  const snap = period.snapshot;
  const incomeLines = snap.incomeByCategory
    .map((c) => `- ${c.label}: ${formatRupiahPlain(c.total)}`)
    .join("\n");
  const expenseLines = snap.expenseByCategory
    .map((c) => `- ${c.label}: ${formatRupiahPlain(c.total)}`)
    .join("\n");

  const content = [
    `Sebagai bagian dari komitmen transparansi dan akuntabilitas pengelolaan Rumah Belajar Griya Asih, berikut ringkasan pengelolaan dana untuk periode ${period.title} (${period.periodStart} s.d. ${period.periodEnd}).`,
    "",
    `Total pemasukan: ${formatRupiahPlain(snap.totalIncome)}`,
    incomeLines || "- Belum ada pemasukan tercatat.",
    "",
    `Total penyaluran & pengeluaran: ${formatRupiahPlain(snap.totalExpense)}`,
    expenseLines || "- Belum ada pengeluaran tercatat.",
    "",
    `Saldo akhir kas & rekening: ${formatRupiahPlain(snap.closingBalanceTotal)}.`,
  ].join("\n");

  const pubRes = await createPublicationDraft(user, {
    serviceUnitId: period.serviceUnitId,
    title: `Laporan Transparansi Keuangan ${period.title}`,
    category: "BERITA",
    excerpt: `Ringkasan pengelolaan dana periode ${period.title}: pemasukan ${formatRupiahPlain(snap.totalIncome)} dan penyaluran ${formatRupiahPlain(snap.totalExpense)}.`,
    content,
  });

  if (!pubRes.success) return pubRes;

  await linkFinancePeriodPublication(period.id, pubRes.data.id, user.id);
  return ok({ periodId: period.id, publicationId: pubRes.data.id });
}

