import { recordAuditLog } from "@/features/audit";
import { getHumanErrorMessage } from "@/lib/messages";
import type { SessionUser } from "@/server/auth/session";
import { fail, ok, type ActionResult } from "@/server/contracts/result";
import {
  authorizeCreateSchedule,
  authorizeUpdateSchedule,
} from "../permissions/academic-policy";
import {
  findScheduleById,
  findSchedulesByUnit,
  insertManagedSchedule,
  softArchiveScheduleRow,
  updateManagedScheduleRow,
} from "../repositories/schedule-repository";
import type { ManagedScheduleDTO } from "../types/academic-types";
import {
  archiveScheduleSchema,
  createScheduleSchema,
  updateScheduleSchema,
} from "../validators/academic-validator";

const DAY_SORT_ORDER: Record<string, number> = {
  Senin: 1,
  Selasa: 2,
  Rabu: 3,
  Kamis: 4,
  Jumat: 5,
  Sabtu: 6,
  Minggu: 7,
};

function sortSchedulesChronologically(
  list: ManagedScheduleDTO[]
): ManagedScheduleDTO[] {
  return [...list].sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1;
    const dayDiff =
      (DAY_SORT_ORDER[a.dayOfWeek] ?? 99) - (DAY_SORT_ORDER[b.dayOfWeek] ?? 99);
    if (dayDiff !== 0) return dayDiff;
    const timeDiff = a.startTime.localeCompare(b.startTime);
    if (timeDiff !== 0) return timeDiff;
    return a.className.localeCompare(b.className, "id");
  });
}

/**
 * Privacy-safe public schedule list for a unit (active schedules in active year).
 */
export async function listPublicActiveSchedulesForUnit(
  serviceUnitId: string,
  academicYearId?: string
): Promise<ManagedScheduleDTO[]> {
  const rows = await findSchedulesByUnit(serviceUnitId, {
    activeOnly: true,
    academicYearId,
  });
  return sortSchedulesChronologically(rows);
}

export async function listSchedulesForManagement(
  serviceUnitId: string,
  academicYearId?: string
): Promise<ManagedScheduleDTO[]> {
  const rows = await findSchedulesByUnit(serviceUnitId, { academicYearId });
  return sortSchedulesChronologically(rows);
}

export async function createManagedSchedule(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<{ id: string; serviceUnitId: string }>> {
  const parsed = createScheduleSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ??
        getHumanErrorMessage("VALIDATION_FAILED"),
      parsed.error.flatten().fieldErrors
    );
  }

  const authz = authorizeCreateSchedule(user, parsed.data.serviceUnitId);
  if (!authz.success) return authz;

  const inserted = await insertManagedSchedule({
    serviceUnitId: parsed.data.serviceUnitId,
    classId: parsed.data.classId,
    subjectId: parsed.data.subjectId,
    teacherId: parsed.data.teacherId,
    dayOfWeek: parsed.data.dayOfWeek,
    startTime: parsed.data.startTime,
    endTime: parsed.data.endTime,
    location: parsed.data.location?.trim() || null,
    actorId: user?.id ?? null,
  });

  const membership = user?.memberships.find(
    (m) => m.serviceUnitId === parsed.data.serviceUnitId
  );
  if (membership) {
    await recordAuditLog({
      organizationId: membership.organizationId,
      serviceUnitId: parsed.data.serviceUnitId,
      actorId: user?.id ?? null,
      action: "ScheduleCreated",
      entityType: "schedule",
      entityId: inserted.id,
      description: `Menambahkan jadwal belajar ${inserted.dayOfWeek} ${inserted.startTime}–${inserted.endTime} WIB.`,
      metadata: {
        dayOfWeek: inserted.dayOfWeek,
        startTime: inserted.startTime,
        endTime: inserted.endTime,
        classId: inserted.classId,
        subjectId: inserted.subjectId,
        teacherId: inserted.teacherId,
      },
    });
  }

  return ok({ id: inserted.id, serviceUnitId: inserted.serviceUnitId });
}

export async function updateManagedSchedule(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<{ id: string; serviceUnitId: string }>> {
  const parsed = updateScheduleSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ??
        getHumanErrorMessage("VALIDATION_FAILED"),
      parsed.error.flatten().fieldErrors
    );
  }

  const authz = authorizeUpdateSchedule(user, parsed.data.serviceUnitId);
  if (!authz.success) return authz;

  const existing = await findScheduleById(parsed.data.scheduleId);
  if (!existing || existing.serviceUnitId !== parsed.data.serviceUnitId) {
    return fail("RESOURCE_NOT_FOUND", "Jadwal belajar tidak ditemukan.");
  }

  const nextActive = parsed.data.active ?? existing.active;
  const isDeactivating = existing.active && !nextActive;
  const trimmedReason = parsed.data.reason?.trim() ?? "";

  if (isDeactivating && trimmedReason.length < 5) {
    return fail(
      "VALIDATION_FAILED",
      "Alasan penonaktifan jadwal wajib diisi minimal 5 karakter."
    );
  }

  const updated = await updateManagedScheduleRow({
    scheduleId: existing.id,
    classId: parsed.data.classId,
    subjectId: parsed.data.subjectId,
    teacherId: parsed.data.teacherId,
    dayOfWeek: parsed.data.dayOfWeek,
    startTime: parsed.data.startTime,
    endTime: parsed.data.endTime,
    location: parsed.data.location?.trim() || null,
    active: nextActive,
    actorId: user?.id ?? null,
  });

  if (!updated) {
    return fail("RESOURCE_NOT_FOUND", "Jadwal belajar tidak ditemukan.");
  }

  const membership = user?.memberships.find(
    (m) => m.serviceUnitId === parsed.data.serviceUnitId
  );
  if (membership) {
    await recordAuditLog({
      organizationId: membership.organizationId,
      serviceUnitId: parsed.data.serviceUnitId,
      actorId: user?.id ?? null,
      action: "ScheduleUpdated",
      entityType: "schedule",
      entityId: updated.id,
      description: isDeactivating
        ? `Menonaktifkan jadwal ${updated.dayOfWeek} ${updated.startTime}–${updated.endTime} WIB. Alasan: ${trimmedReason}`
        : `Memperbarui jadwal belajar ${updated.dayOfWeek} ${updated.startTime}–${updated.endTime} WIB.`,
      metadata: {
        dayOfWeek: updated.dayOfWeek,
        startTime: updated.startTime,
        endTime: updated.endTime,
        active: updated.active,
        ...(trimmedReason ? { reason: trimmedReason } : {}),
      },
    });
  }

  return ok({ id: updated.id, serviceUnitId: updated.serviceUnitId });
}

export async function archiveManagedSchedule(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<{ archived: true; serviceUnitId: string }>> {
  const parsed = archiveScheduleSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ??
        getHumanErrorMessage("VALIDATION_FAILED"),
      parsed.error.flatten().fieldErrors
    );
  }

  const authz = authorizeUpdateSchedule(user, parsed.data.serviceUnitId);
  if (!authz.success) return authz;

  const existing = await findScheduleById(parsed.data.scheduleId);
  if (!existing || existing.serviceUnitId !== parsed.data.serviceUnitId) {
    return fail("RESOURCE_NOT_FOUND", "Jadwal belajar tidak ditemukan.");
  }

  await softArchiveScheduleRow(existing.id, user?.id ?? null);

  const membership = user?.memberships.find(
    (m) => m.serviceUnitId === parsed.data.serviceUnitId
  );
  if (membership) {
    await recordAuditLog({
      organizationId: membership.organizationId,
      serviceUnitId: parsed.data.serviceUnitId,
      actorId: user?.id ?? null,
      action: "ScheduleArchived",
      entityType: "schedule",
      entityId: existing.id,
      description: `Mengarsipkan jadwal ${existing.dayOfWeek} ${existing.startTime}–${existing.endTime} WIB. Alasan: ${parsed.data.reason}`,
      metadata: {
        dayOfWeek: existing.dayOfWeek,
        startTime: existing.startTime,
        endTime: existing.endTime,
        reason: parsed.data.reason,
      },
    });
  }

  return ok({ archived: true, serviceUnitId: existing.serviceUnitId });
}

