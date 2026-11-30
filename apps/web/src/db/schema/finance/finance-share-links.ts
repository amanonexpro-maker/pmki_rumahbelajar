import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import {
  archiveColumns,
  auditColumns,
  dataClassificationEnum,
  newId,
} from "../_shared";
import { users } from "../identity/users";
import { organizations } from "../organization/organizations";
import { programs } from "../organization/programs";
import { serviceUnits } from "../organization/service-units";
import { financePeriods } from "./finance-periods";

/**
 * Controlled external share links for donors / stakeholders.
 * Stores only SHA-256 hash of the token; raw token is returned once at creation.
 */
export const financeShareLinks = pgTable(
  "finance_share_links",
  {
    id: uuid("id").primaryKey().$defaultFn(newId),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict" }),
    serviceUnitId: uuid("service_unit_id")
      .notNull()
      .references(() => serviceUnits.id, { onDelete: "restrict" }),
    periodId: uuid("period_id")
      .notNull()
      .references(() => financePeriods.id, { onDelete: "restrict" }),
    programId: uuid("program_id").references(() => programs.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    recipientLabel: text("recipient_label"),
    tokenHash: text("token_hash").notNull(),
    classification: dataClassificationEnum("classification")
      .notNull()
      .default("STAKEHOLDER"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    revokedBy: uuid("revoked_by").references(() => users.id, {
      onDelete: "set null",
    }),
    accessCount: integer("access_count").notNull().default(0),
    lastAccessedAt: timestamp("last_accessed_at", { withTimezone: true }),
    ...auditColumns,
    ...archiveColumns,
  },
  (t) => [
    uniqueIndex("finance_share_links_token_hash_uidx").on(t.tokenHash),
    index("finance_share_links_unit_period_idx").on(
      t.serviceUnitId,
      t.periodId
    ),
  ]
);

export type FinanceShareLinkRow = typeof financeShareLinks.$inferSelect;

