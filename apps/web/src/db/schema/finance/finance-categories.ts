import {
  boolean,
  index,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import {
  archiveColumns,
  auditColumns,
  financeTransactionTypeEnum,
  newId,
} from "../_shared";
import { organizations } from "../organization/organizations";
import { serviceUnits } from "../organization/service-units";

/**
 * Income & expense categories owned by Finance domain.
 * Categories apply to INCOME or EXPENSE (transfers use internal accounts directly).
 */
export const financeCategories = pgTable(
  "finance_categories",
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
    transactionType: financeTransactionTypeEnum("transaction_type").notNull(),
    description: text("description"),
    publicLabel: text("public_label"),
    active: boolean("active").notNull().default(true),
    ...auditColumns,
    ...archiveColumns,
  },
  (t) => [
    uniqueIndex("finance_categories_unit_code_uidx").on(t.serviceUnitId, t.code),
    index("finance_categories_unit_type_idx").on(
      t.serviceUnitId,
      t.transactionType
    ),
  ]
);

export type FinanceCategoryRow = typeof financeCategories.$inferSelect;

