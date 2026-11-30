import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import {
  archiveColumns,
  auditColumns,
  financeAccountTypeEnum,
  newId,
} from "../_shared";
import { organizations } from "../organization/organizations";
import { serviceUnits } from "../organization/service-units";

/**
 * Multi-cash / bank / e-wallet accounts owned by Finance domain.
 */
export const financeAccounts = pgTable(
  "finance_accounts",
  {
    id: uuid("id").primaryKey().$defaultFn(newId),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict" }),
    serviceUnitId: uuid("service_unit_id")
      .notNull()
      .references(() => serviceUnits.id, { onDelete: "restrict" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    accountType: financeAccountTypeEnum("account_type").notNull(),
    accountNumberMasked: text("account_number_masked"),
    openingBalance: bigint("opening_balance", { mode: "number" })
      .notNull()
      .default(0),
    active: boolean("active").notNull().default(true),
    ...auditColumns,
    ...archiveColumns,
  },
  (t) => [
    uniqueIndex("finance_accounts_unit_code_uidx").on(t.serviceUnitId, t.code),
    index("finance_accounts_unit_active_idx").on(t.serviceUnitId, t.active),
    check("finance_accounts_opening_balance_nonneg", sql`${t.openingBalance} >= 0`),
  ]
);

export type FinanceAccountRow = typeof financeAccounts.$inferSelect;

