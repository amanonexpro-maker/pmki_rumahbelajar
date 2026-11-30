import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  date,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import {
  archiveColumns,
  auditColumns,
  financePeriodStatusEnum,
  newId,
} from "../_shared";
import { reports } from "../governance/reports";
import { users } from "../identity/users";
import { organizations } from "../organization/organizations";
import { serviceUnits } from "../organization/service-units";
import { publications } from "../publishing/publications";

export interface FinancePeriodSnapshot {
  totalIncome: number;
  totalExpense: number;
  netBalanceChange: number;
  openingBalanceTotal: number;
  closingBalanceTotal: number;
  incomeByCategory: Array<{
    categoryId: string | null;
    label: string;
    total: number;
  }>;
  expenseByCategory: Array<{
    categoryId: string | null;
    label: string;
    total: number;
  }>;
  accountBalances: Array<{
    accountId: string;
    name: string;
    accountType: string;
    closingBalance: number;
  }>;
  transactionCount: number;
}

/**
 * Financial accounting periods with governance & publishing links.
 * Public /transparansi reads only periods whose linked governance report is APPROVED.
 */
export const financePeriods = pgTable(
  "finance_periods",
  {
    id: uuid("id").primaryKey().$defaultFn(newId),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict" }),
    serviceUnitId: uuid("service_unit_id")
      .notNull()
      .references(() => serviceUnits.id, { onDelete: "restrict" }),
    code: text("code").notNull(),
    title: text("title").notNull(),
    periodStart: date("period_start").notNull(),
    periodEnd: date("period_end").notNull(),
    status: financePeriodStatusEnum("status").notNull().default("OPEN"),
    totalIncome: bigint("total_income", { mode: "number" }).notNull().default(0),
    totalExpense: bigint("total_expense", { mode: "number" }).notNull().default(0),
    closingBalance: bigint("closing_balance", { mode: "number" })
      .notNull()
      .default(0),
    snapshot: jsonb("snapshot").$type<FinancePeriodSnapshot>(),
    closedBy: uuid("closed_by").references(() => users.id, {
      onDelete: "set null",
    }),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    reportId: uuid("report_id").references(() => reports.id, {
      onDelete: "set null",
    }),
    publicationId: uuid("publication_id").references(() => publications.id, {
      onDelete: "set null",
    }),
    notes: text("notes"),
    ...auditColumns,
    ...archiveColumns,
  },
  (t) => [
    uniqueIndex("finance_periods_unit_code_uidx").on(t.serviceUnitId, t.code),
    index("finance_periods_unit_status_idx").on(t.serviceUnitId, t.status),
    index("finance_periods_dates_idx").on(t.periodStart, t.periodEnd),
    check("finance_periods_date_range_valid", sql`${t.periodEnd} >= ${t.periodStart}`),
  ]
);

export type FinancePeriodRow = typeof financePeriods.$inferSelect;

