import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import {
  archiveColumns,
  auditColumns,
  dataClassificationEnum,
  financeTransactionStatusEnum,
  financeTransactionTypeEnum,
  newId,
} from "../_shared";
import { users } from "../identity/users";
import { mediaAssets } from "../media/media-assets";
import { organizations } from "../organization/organizations";
import { programs } from "../organization/programs";
import { serviceUnits } from "../organization/service-units";
import { financeAccounts } from "./finance-accounts";
import { financeCategories } from "./finance-categories";
import { financePeriods } from "./finance-periods";

/**
 * Financial transactions (INCOME, EXPENSE, TRANSFER) owned by Finance domain.
 * Verified or closed-period transactions are immutable; corrections use VOID + reason.
 */
export const financeTransactions = pgTable(
  "finance_transactions",
  {
    id: uuid("id").primaryKey().$defaultFn(newId),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict" }),
    serviceUnitId: uuid("service_unit_id")
      .notNull()
      .references(() => serviceUnits.id, { onDelete: "restrict" }),
    programId: uuid("program_id").references(() => programs.id, {
      onDelete: "set null",
    }),
    periodId: uuid("period_id").references(() => financePeriods.id, {
      onDelete: "set null",
    }),
    transactionNumber: text("transaction_number").notNull(),
    transactionType: financeTransactionTypeEnum("transaction_type").notNull(),
    status: financeTransactionStatusEnum("status")
      .notNull()
      .default("RECORDED"),
    transactionDate: date("transaction_date").notNull(),
    amount: bigint("amount", { mode: "number" }).notNull(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => financeAccounts.id, { onDelete: "restrict" }),
    destinationAccountId: uuid("destination_account_id").references(
      () => financeAccounts.id,
      { onDelete: "restrict" }
    ),
    categoryId: uuid("category_id").references(() => financeCategories.id, {
      onDelete: "restrict",
    }),
    counterpartyName: text("counterparty_name"),
    counterpartyAnonymous: boolean("counterparty_anonymous")
      .notNull()
      .default(true),
    description: text("description").notNull(),
    classification: dataClassificationEnum("classification")
      .notNull()
      .default("INTERNAL"),
    receiptMediaId: uuid("receipt_media_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    verifiedBy: uuid("verified_by").references(() => users.id, {
      onDelete: "set null",
    }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    voidedBy: uuid("voided_by").references(() => users.id, {
      onDelete: "set null",
    }),
    voidedAt: timestamp("voided_at", { withTimezone: true }),
    voidReason: text("void_reason"),
    ...auditColumns,
    ...archiveColumns,
  },
  (t) => [
    index("finance_transactions_unit_date_idx").on(
      t.serviceUnitId,
      t.transactionDate
    ),
    index("finance_transactions_account_idx").on(t.accountId),
    index("finance_transactions_dest_account_idx").on(t.destinationAccountId),
    index("finance_transactions_period_idx").on(t.periodId),
    index("finance_transactions_status_idx").on(t.status),
    check("finance_transactions_amount_positive", sql`${t.amount} > 0`),
    check(
      "finance_transactions_transfer_accounts_valid",
      sql`(${t.transactionType} <> 'TRANSFER' AND ${t.destinationAccountId} IS NULL) OR (${t.transactionType} = 'TRANSFER' AND ${t.destinationAccountId} IS NOT NULL AND ${t.destinationAccountId} <> ${t.accountId})`
    ),
  ]
);

export type FinanceTransactionRow = typeof financeTransactions.$inferSelect;

