import { and, desc, eq, gte, inArray, isNull, lte, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  financeAccounts,
  financeCategories,
  financePeriods,
  financeShareLinks,
  financeTransactions,
  publications,
  reports,
  type FinanceAccountRow,
  type FinanceCategoryRow,
  type FinancePeriodRow,
  type FinancePeriodSnapshot,
  type FinanceShareLinkRow,
  type FinanceTransactionRow,
} from "@/db/schema";

export async function findFinanceAccountsByUnitIds(
  unitIds: string[],
  includeInactive = false
): Promise<FinanceAccountRow[]> {
  if (unitIds.length === 0) return [];
  const filters = [
    inArray(financeAccounts.serviceUnitId, unitIds),
    isNull(financeAccounts.archivedAt),
  ];
  if (!includeInactive) {
    filters.push(eq(financeAccounts.active, true));
  }
  return db
    .select()
    .from(financeAccounts)
    .where(and(...filters))
    .orderBy(financeAccounts.code);
}

export async function findFinanceAccountById(
  id: string
): Promise<FinanceAccountRow | null> {
  const rows = await db
    .select()
    .from(financeAccounts)
    .where(and(eq(financeAccounts.id, id), isNull(financeAccounts.archivedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function insertFinanceAccount(
  values: typeof financeAccounts.$inferInsert
): Promise<FinanceAccountRow> {
  const [inserted] = await db
    .insert(financeAccounts)
    .values(values)
    .returning();
  return inserted;
}

export async function findFinanceCategoriesByUnitIds(
  unitIds: string[]
): Promise<FinanceCategoryRow[]> {
  if (unitIds.length === 0) return [];
  return db
    .select()
    .from(financeCategories)
    .where(
      and(
        inArray(financeCategories.serviceUnitId, unitIds),
        isNull(financeCategories.archivedAt),
        eq(financeCategories.active, true)
      )
    )
    .orderBy(financeCategories.transactionType, financeCategories.code);
}

export async function findFinanceCategoryById(
  id: string
): Promise<FinanceCategoryRow | null> {
  const rows = await db
    .select()
    .from(financeCategories)
    .where(
      and(eq(financeCategories.id, id), isNull(financeCategories.archivedAt))
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function insertFinanceCategory(
  values: typeof financeCategories.$inferInsert
): Promise<FinanceCategoryRow> {
  const [inserted] = await db
    .insert(financeCategories)
    .values(values)
    .returning();
  return inserted;
}

export async function findFinanceTransactionSummaryByUnitIds(
  unitIds: string[]
): Promise<{
  totalIncome: number;
  totalExpense: number;
  pendingVerifyCount: number;
}> {
  if (unitIds.length === 0) {
    return { totalIncome: 0, totalExpense: 0, pendingVerifyCount: 0 };
  }

  const [row] = await db
    .select({
      totalIncome: sql<number>`coalesce(sum(case when ${financeTransactions.status} in ('RECORDED', 'VERIFIED') and ${financeTransactions.transactionType} = 'INCOME' then ${financeTransactions.amount} else 0 end), 0)::int`,
      totalExpense: sql<number>`coalesce(sum(case when ${financeTransactions.status} in ('RECORDED', 'VERIFIED') and ${financeTransactions.transactionType} = 'EXPENSE' then ${financeTransactions.amount} else 0 end), 0)::int`,
      pendingVerifyCount: sql<number>`coalesce(sum(case when ${financeTransactions.status} = 'RECORDED' then 1 else 0 end), 0)::int`,
    })
    .from(financeTransactions)
    .where(
      and(
        inArray(financeTransactions.serviceUnitId, unitIds),
        isNull(financeTransactions.archivedAt)
      )
    );

  return {
    totalIncome: Number(row?.totalIncome ?? 0),
    totalExpense: Number(row?.totalExpense ?? 0),
    pendingVerifyCount: Number(row?.pendingVerifyCount ?? 0),
  };
}

export async function findFinanceTransactionsByUnitIds(
  unitIds: string[],
  limit = 100
): Promise<FinanceTransactionRow[]> {
  if (unitIds.length === 0) return [];
  return db
    .select()
    .from(financeTransactions)
    .where(
      and(
        inArray(financeTransactions.serviceUnitId, unitIds),
        isNull(financeTransactions.archivedAt)
      )
    )
    .orderBy(
      desc(financeTransactions.transactionDate),
      desc(financeTransactions.createdAt)
    )
    .limit(limit);
}

export async function findFinanceTransactionsInDateRange(
  serviceUnitId: string,
  periodStart: string,
  periodEnd: string
): Promise<FinanceTransactionRow[]> {
  return db
    .select()
    .from(financeTransactions)
    .where(
      and(
        eq(financeTransactions.serviceUnitId, serviceUnitId),
        isNull(financeTransactions.archivedAt),
        gte(financeTransactions.transactionDate, periodStart),
        lte(financeTransactions.transactionDate, periodEnd),
        or(
          eq(financeTransactions.status, "RECORDED"),
          eq(financeTransactions.status, "VERIFIED")
        )
      )
    )
    .orderBy(financeTransactions.transactionDate);
}

export async function findFinanceTransactionById(
  id: string
): Promise<FinanceTransactionRow | null> {
  const rows = await db
    .select()
    .from(financeTransactions)
    .where(
      and(
        eq(financeTransactions.id, id),
        isNull(financeTransactions.archivedAt)
      )
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function insertFinanceTransaction(
  values: typeof financeTransactions.$inferInsert
): Promise<FinanceTransactionRow> {
  const [inserted] = await db
    .insert(financeTransactions)
    .values(values)
    .returning();
  return inserted;
}

export async function updateFinanceTransactionVerification(
  id: string,
  verifiedBy: string
): Promise<FinanceTransactionRow | null> {
  const [updated] = await db
    .update(financeTransactions)
    .set({
      status: "VERIFIED",
      verifiedBy,
      verifiedAt: new Date(),
      updatedBy: verifiedBy,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(financeTransactions.id, id),
        isNull(financeTransactions.archivedAt)
      )
    )
    .returning();
  return updated ?? null;
}

export async function updateFinanceTransactionVoided(
  id: string,
  voidedBy: string,
  voidReason: string
): Promise<FinanceTransactionRow | null> {
  const [updated] = await db
    .update(financeTransactions)
    .set({
      status: "VOIDED",
      voidedBy,
      voidedAt: new Date(),
      voidReason,
      updatedBy: voidedBy,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(financeTransactions.id, id),
        isNull(financeTransactions.archivedAt)
      )
    )
    .returning();
  return updated ?? null;
}

export async function findFinancePeriodsByUnitIds(
  unitIds: string[]
): Promise<FinancePeriodRow[]> {
  if (unitIds.length === 0) return [];
  return db
    .select()
    .from(financePeriods)
    .where(
      and(
        inArray(financePeriods.serviceUnitId, unitIds),
        isNull(financePeriods.archivedAt)
      )
    )
    .orderBy(desc(financePeriods.periodStart));
}

export async function findFinancePeriodById(
  id: string
): Promise<FinancePeriodRow | null> {
  const rows = await db
    .select()
    .from(financePeriods)
    .where(and(eq(financePeriods.id, id), isNull(financePeriods.archivedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function insertFinancePeriod(
  values: typeof financePeriods.$inferInsert
): Promise<FinancePeriodRow> {
  const [inserted] = await db
    .insert(financePeriods)
    .values(values)
    .returning();
  return inserted;
}

export async function closeFinancePeriodById(
  id: string,
  params: {
    closedBy: string;
    totalIncome: number;
    totalExpense: number;
    closingBalance: number;
    snapshot: FinancePeriodSnapshot;
  }
): Promise<FinancePeriodRow | null> {
  const [updated] = await db
    .update(financePeriods)
    .set({
      status: "CLOSED",
      closedBy: params.closedBy,
      closedAt: new Date(),
      totalIncome: params.totalIncome,
      totalExpense: params.totalExpense,
      closingBalance: params.closingBalance,
      snapshot: params.snapshot,
      updatedBy: params.closedBy,
      updatedAt: new Date(),
    })
    .where(and(eq(financePeriods.id, id), isNull(financePeriods.archivedAt)))
    .returning();
  return updated ?? null;
}

export async function linkFinancePeriodReport(
  id: string,
  reportId: string,
  updatedBy: string
): Promise<FinancePeriodRow | null> {
  const [updated] = await db
    .update(financePeriods)
    .set({
      reportId,
      updatedBy,
      updatedAt: new Date(),
    })
    .where(and(eq(financePeriods.id, id), isNull(financePeriods.archivedAt)))
    .returning();
  return updated ?? null;
}

export async function linkFinancePeriodPublication(
  id: string,
  publicationId: string,
  updatedBy: string
): Promise<FinancePeriodRow | null> {
  const [updated] = await db
    .update(financePeriods)
    .set({
      publicationId,
      updatedBy,
      updatedAt: new Date(),
    })
    .where(and(eq(financePeriods.id, id), isNull(financePeriods.archivedAt)))
    .returning();
  return updated ?? null;
}

export async function insertFinanceShareLink(
  values: typeof financeShareLinks.$inferInsert
): Promise<FinanceShareLinkRow> {
  const [inserted] = await db
    .insert(financeShareLinks)
    .values(values)
    .returning();
  return inserted;
}

export async function findFinanceShareLinksByUnitIds(
  unitIds: string[]
): Promise<FinanceShareLinkRow[]> {
  if (unitIds.length === 0) return [];
  return db
    .select()
    .from(financeShareLinks)
    .where(
      and(
        inArray(financeShareLinks.serviceUnitId, unitIds),
        isNull(financeShareLinks.archivedAt)
      )
    )
    .orderBy(desc(financeShareLinks.createdAt));
}

export async function findFinanceShareLinkById(
  id: string
): Promise<FinanceShareLinkRow | null> {
  const rows = await db
    .select()
    .from(financeShareLinks)
    .where(
      and(eq(financeShareLinks.id, id), isNull(financeShareLinks.archivedAt))
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function findFinanceShareLinkByTokenHash(
  tokenHash: string
): Promise<FinanceShareLinkRow | null> {
  const rows = await db
    .select()
    .from(financeShareLinks)
    .where(
      and(
        eq(financeShareLinks.tokenHash, tokenHash),
        isNull(financeShareLinks.archivedAt)
      )
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function incrementShareLinkAccess(id: string): Promise<void> {
  await db
    .update(financeShareLinks)
    .set({
      accessCount: sql`${financeShareLinks.accessCount} + 1`,
      lastAccessedAt: new Date(),
    })
    .where(eq(financeShareLinks.id, id));
}

export async function revokeFinanceShareLinkById(
  id: string,
  revokedBy: string
): Promise<FinanceShareLinkRow | null> {
  const [updated] = await db
    .update(financeShareLinks)
    .set({
      revokedAt: new Date(),
      revokedBy,
      updatedBy: revokedBy,
      updatedAt: new Date(),
    })
    .where(
      and(eq(financeShareLinks.id, id), isNull(financeShareLinks.archivedAt))
    )
    .returning();
  return updated ?? null;
}

export async function findApprovedPublicTransparencyPeriods(): Promise<
  Array<{
    period: FinancePeriodRow;
    reportUpdatedAt: Date | null;
    publicationSlug: string | null;
  }>
> {
  const rows = await db
    .select({
      period: financePeriods,
      reportUpdatedAt: reports.updatedAt,
      publicationSlug: publications.slug,
    })
    .from(financePeriods)
    .innerJoin(reports, eq(financePeriods.reportId, reports.id))
    .leftJoin(
      publications,
      and(
        eq(financePeriods.publicationId, publications.id),
        eq(publications.status, "PUBLISHED"),
        isNull(publications.archivedAt)
      )
    )
    .where(
      and(
        eq(financePeriods.status, "CLOSED"),
        eq(reports.status, "APPROVED"),
        eq(reports.classification, "PUBLIC"),
        isNull(financePeriods.archivedAt),
        isNull(reports.archivedAt)
      )
    )
    .orderBy(desc(financePeriods.periodStart));

  return rows;
}

