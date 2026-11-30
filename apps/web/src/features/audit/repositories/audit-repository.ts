import { and, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { auditLogs } from "@/db/schema";
import type { AuditSortBy, AuditSortDir } from "../types/audit-types";

export interface CreateAuditLogInput {
  organizationId?: string | null;
  serviceUnitId?: string | null;
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  description: string;
  metadata?: Record<string, unknown>;
  originalTimestamp?: Date | null;
  syncedAt?: Date | null;
}

/**
 * Audit Domain Repository (11 §18, 04 §23).
 * APPEND-ONLY BY DESIGN: Contains only `insertAuditLog` and read queries (`find*`).
 * Zero UPDATE or DELETE methods exist in this repository, and PostgreSQL trigger
 * `trg_audit_logs_immutable` blocks UPDATE/DELETE at the database level.
 */
export async function insertAuditLog(input: CreateAuditLogInput) {
  const [inserted] = await db
    .insert(auditLogs)
    .values({
      organizationId: input.organizationId ?? null,
      serviceUnitId: input.serviceUnitId ?? null,
      actorId: input.actorId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      description: input.description,
      metadata: input.metadata ?? {},
      originalTimestamp: input.originalTimestamp ?? null,
      syncedAt: input.syncedAt ?? null,
    })
    .returning();
  return inserted;
}

export async function findAuditLogsByEntity(
  entityType: string,
  entityId: string
) {
  return db
    .select()
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.entityType, entityType),
        eq(auditLogs.entityId, entityId)
      )
    )
    .orderBy(desc(auditLogs.createdAt));
}

export async function findAuditLogsFiltered(params: {
  search?: string;
  action?: string;
  entityType?: string;
  actorId?: string;
  sortBy?: AuditSortBy;
  sortDir?: AuditSortDir;
  actorOrderIds?: string[];
  page?: number;
  pageSize?: number;
}) {
  const conditions = [];

  if (params.action && params.action !== "ALL") {
    conditions.push(eq(auditLogs.action, params.action));
  }
  if (params.entityType && params.entityType !== "ALL") {
    conditions.push(eq(auditLogs.entityType, params.entityType));
  }
  if (params.actorId && params.actorId !== "ALL") {
    conditions.push(eq(auditLogs.actorId, params.actorId));
  }

  const trimmedSearch = params.search?.trim();
  if (trimmedSearch) {
    const pattern = `%${trimmedSearch}%`;
    const searchCond = or(
      ilike(auditLogs.description, pattern),
      ilike(auditLogs.entityId, pattern),
      ilike(auditLogs.action, pattern)
    );
    if (searchCond) conditions.push(searchCond);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const pageSize = Math.max(1, Math.min(50, params.pageSize ?? 20));

  const [countRow] = await db
    .select({ total: count() })
    .from(auditLogs)
    .where(whereClause);

  const totalCount = Number(countRow?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const page = Math.max(1, Math.min(totalPages, params.page ?? 1));

  if (totalCount === 0) {
    return {
      rows: [],
      totalCount: 0,
      page: 1,
      pageSize,
      totalPages: 1,
    };
  }

  const sortBy = params.sortBy ?? "createdAt";
  const isAsc = params.sortDir === "asc";

  let orderByClauses;
  if (sortBy === "action") {
    orderByClauses = [
      isAsc ? asc(auditLogs.action) : desc(auditLogs.action),
      desc(auditLogs.createdAt),
    ];
  } else if (sortBy === "entityType") {
    orderByClauses = [
      isAsc ? asc(auditLogs.entityType) : desc(auditLogs.entityType),
      desc(auditLogs.createdAt),
    ];
  } else if (
    sortBy === "actor" &&
    params.actorOrderIds &&
    params.actorOrderIds.length > 0
  ) {
    const cases = params.actorOrderIds.map(
      (id, idx) => sql`WHEN ${auditLogs.actorId} = ${id} THEN ${idx}`
    );
    const actorRank = sql`CASE ${sql.join(cases, sql` `)} ELSE ${params.actorOrderIds.length} END`;
    orderByClauses = [
      isAsc ? asc(actorRank) : desc(actorRank),
      desc(auditLogs.createdAt),
    ];
  } else if (sortBy === "actor") {
    orderByClauses = [
      isAsc ? asc(auditLogs.actorId) : desc(auditLogs.actorId),
      desc(auditLogs.createdAt),
    ];
  } else {
    orderByClauses = [
      isAsc ? asc(auditLogs.createdAt) : desc(auditLogs.createdAt),
    ];
  }

  const rows = await db
    .select()
    .from(auditLogs)
    .where(whereClause)
    .orderBy(...orderByClauses)
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return {
    rows,
    totalCount,
    page,
    pageSize,
    totalPages,
  };
}
