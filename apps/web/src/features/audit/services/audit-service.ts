import { getUserNamesByIds, listAllIdentityUsers } from "@/features/identity";
import type { SessionUser } from "@/server/auth/session";
import { ok, type ActionResult } from "@/server/contracts/result";
import {
  emitDomainEvent,
  subscribeDomainEvent,
  type DomainEventPayload,
} from "@/server/events/domain-events";
import { authorizeReadAuditLogs } from "../permissions/audit-policy";
import {
  findAuditLogsByEntity,
  findAuditLogsFiltered,
  insertAuditLog,
  type CreateAuditLogInput,
} from "../repositories/audit-repository";
import {
  getAuditActionLabel,
  type AuditLogFilterParams,
  type AuditLogItemDTO,
  type AuditLogListResultDTO,
} from "../types/audit-types";

let subscribed = false;

/**
 * Ensures the Audit Domain subscribes once to all canonical Domain Events (11 §18, §31).
 */
export function ensureAuditEventSubscriber(): void {
  if (subscribed) return;
  subscribed = true;

  subscribeDomainEvent("*", async (event: DomainEventPayload) => {
    await insertAuditLog({
      organizationId: event.organizationId,
      serviceUnitId: event.serviceUnitId,
      actorId: event.actorId,
      action: event.name,
      entityType: event.entityType,
      entityId: event.entityId,
      description: event.description,
      metadata: event.metadata,
      originalTimestamp: event.occurredAt ?? new Date(),
    });
  });
}

ensureAuditEventSubscriber();

export async function recordAuditLog(input: CreateAuditLogInput) {
  return insertAuditLog(input);
}

export async function recordDomainAuditEvent(event: DomainEventPayload) {
  ensureAuditEventSubscriber();
  await emitDomainEvent(event);
}

export async function listEntityAuditLogs(
  entityType: string,
  entityId: string
) {
  return findAuditLogsByEntity(entityType, entityId);
}

export async function listAuditLogsForWorkspace(
  user: SessionUser | null | undefined,
  filters: AuditLogFilterParams = {}
): Promise<ActionResult<AuditLogListResultDTO>> {
  const authz = authorizeReadAuditLogs(user);
  if (!authz.success) return authz;

  const sortBy = filters.sortBy ?? "createdAt";
  const sortDir = filters.sortDir ?? "desc";

  let actorOrderIds: string[] | undefined;
  if (sortBy === "actor") {
    const allUsers = await listAllIdentityUsers();
    actorOrderIds = [...allUsers]
      .sort((a, b) => a.name.localeCompare(b.name, "id"))
      .map((u) => u.id);
  }

  const { rows, totalCount, page, pageSize, totalPages } =
    await findAuditLogsFiltered({
      search: filters.search,
      action: filters.action,
      entityType: filters.entityType,
      actorId: filters.actorId,
      sortBy,
      sortDir,
      actorOrderIds,
      page: filters.page,
      pageSize: filters.pageSize,
    });

  const actorIds = Array.from(
    new Set(
      rows.map((r) => r.actorId ?? "").filter((id) => id.length > 0)
    )
  );
  const actorNameMap =
    actorIds.length > 0
      ? await getUserNamesByIds(actorIds)
      : new Map<string, string>();

  const items: AuditLogItemDTO[] = rows.map((row) => ({
    id: row.id,
    organizationId: row.organizationId,
    serviceUnitId: row.serviceUnitId,
    actorId: row.actorId,
    actorName: row.actorId
      ? (actorNameMap.get(row.actorId) ?? "Pengguna PMKI")
      : "Sistem / Publik",
    action: row.action,
    actionLabel: getAuditActionLabel(row.action),
    entityType: row.entityType,
    entityId: row.entityId,
    description: row.description,
    metadata: (row.metadata as Record<string, unknown>) ?? {},
    originalTimestamp: row.originalTimestamp
      ? row.originalTimestamp.toISOString()
      : null,
    syncedAt: row.syncedAt ? row.syncedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  }));

  return ok({
    items,
    totalCount,
    page,
    pageSize,
    totalPages,
  });
}
