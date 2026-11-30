import { recordAuditLog } from "@/features/audit";
import { getHumanErrorMessage } from "@/lib/messages";
import type { SessionUser } from "@/server/auth/session";
import { fail, ok, type ActionResult } from "@/server/contracts/result";
import { authorizeManageSubjects } from "../permissions/academic-policy";
import {
  countActiveSchedulesForSubject,
  findActiveSubjectsByUnit,
  findSubjectByCodeInUnit,
  findSubjectById,
  findSubjectsByUnit,
  insertManagedSubject,
  softArchiveSubjectRow,
  updateManagedSubjectRow,
} from "../repositories/subject-repository";
import type { SubjectDTO } from "../types/academic-types";
import {
  archiveSubjectSchema,
  createSubjectSchema,
  updateSubjectSchema,
} from "../validators/academic-validator";

/**
 * Privacy-safe public list of active subjects/curriculum items for a unit.
 */
export async function listPublicActiveSubjectsForUnit(
  serviceUnitId: string
): Promise<SubjectDTO[]> {
  return findActiveSubjectsByUnit(serviceUnitId);
}

export async function listSubjectsForManagement(
  serviceUnitId: string
): Promise<SubjectDTO[]> {
  return findSubjectsByUnit(serviceUnitId);
}

export async function createManagedSubject(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<{ id: string; serviceUnitId: string }>> {
  const parsed = createSubjectSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ??
        getHumanErrorMessage("VALIDATION_FAILED"),
      parsed.error.flatten().fieldErrors
    );
  }

  const authz = authorizeManageSubjects(user, parsed.data.serviceUnitId);
  if (!authz.success) return authz;

  const duplicate = await findSubjectByCodeInUnit(
    parsed.data.serviceUnitId,
    parsed.data.code
  );
  if (duplicate) {
    return fail(
      "VALIDATION_FAILED",
      `Kode mata pelajaran "${parsed.data.code}" sudah digunakan di unit ini.`
    );
  }

  const inserted = await insertManagedSubject({
    serviceUnitId: parsed.data.serviceUnitId,
    code: parsed.data.code,
    name: parsed.data.name,
    description: parsed.data.description?.trim() || null,
    active: parsed.data.active,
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
      action: "SubjectCreated",
      entityType: "subject",
      entityId: inserted.id,
      description: `Menambahkan mata pelajaran ${inserted.name} (${inserted.code}).`,
      metadata: { code: inserted.code, active: inserted.active },
    });
  }

  return ok({ id: inserted.id, serviceUnitId: inserted.serviceUnitId });
}

export async function updateManagedSubject(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<{ id: string; serviceUnitId: string }>> {
  const parsed = updateSubjectSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ??
        getHumanErrorMessage("VALIDATION_FAILED"),
      parsed.error.flatten().fieldErrors
    );
  }

  const authz = authorizeManageSubjects(user, parsed.data.serviceUnitId);
  if (!authz.success) return authz;

  const existing = await findSubjectById(parsed.data.subjectId);
  if (!existing || existing.serviceUnitId !== parsed.data.serviceUnitId) {
    return fail("RESOURCE_NOT_FOUND", "Mata pelajaran tidak ditemukan.");
  }

  if (existing.code !== parsed.data.code) {
    const duplicate = await findSubjectByCodeInUnit(
      parsed.data.serviceUnitId,
      parsed.data.code
    );
    if (duplicate && duplicate.id !== existing.id) {
      return fail(
        "VALIDATION_FAILED",
        `Kode mata pelajaran "${parsed.data.code}" sudah digunakan.`
      );
    }
  }

  const nextActive = parsed.data.active ?? existing.active;
  const isDeactivating = existing.active && !nextActive;
  const trimmedReason = parsed.data.reason?.trim() ?? "";

  if (isDeactivating && trimmedReason.length < 5) {
    return fail(
      "VALIDATION_FAILED",
      "Alasan penonaktifan mata pelajaran wajib diisi minimal 5 karakter."
    );
  }

  const updated = await updateManagedSubjectRow({
    subjectId: existing.id,
    code: parsed.data.code,
    name: parsed.data.name,
    description: parsed.data.description?.trim() || null,
    active: nextActive,
    actorId: user?.id ?? null,
  });

  if (!updated) {
    return fail("RESOURCE_NOT_FOUND", "Mata pelajaran tidak ditemukan.");
  }

  const membership = user?.memberships.find(
    (m) => m.serviceUnitId === parsed.data.serviceUnitId
  );
  if (membership) {
    await recordAuditLog({
      organizationId: membership.organizationId,
      serviceUnitId: parsed.data.serviceUnitId,
      actorId: user?.id ?? null,
      action: "SubjectUpdated",
      entityType: "subject",
      entityId: updated.id,
      description: isDeactivating
        ? `Menonaktifkan mata pelajaran ${updated.name} (${updated.code}). Alasan: ${trimmedReason}`
        : `Memperbarui mata pelajaran ${updated.name} (${updated.code}).`,
      metadata: {
        code: updated.code,
        active: updated.active,
        ...(trimmedReason ? { reason: trimmedReason } : {}),
      },
    });
  }

  return ok({ id: updated.id, serviceUnitId: updated.serviceUnitId });
}

export async function archiveManagedSubject(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<{ archived: true; serviceUnitId: string }>> {
  const parsed = archiveSubjectSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ??
        getHumanErrorMessage("VALIDATION_FAILED"),
      parsed.error.flatten().fieldErrors
    );
  }

  const authz = authorizeManageSubjects(user, parsed.data.serviceUnitId);
  if (!authz.success) return authz;

  const existing = await findSubjectById(parsed.data.subjectId);
  if (!existing || existing.serviceUnitId !== parsed.data.serviceUnitId) {
    return fail("RESOURCE_NOT_FOUND", "Mata pelajaran tidak ditemukan.");
  }

  const activeSchedules = await countActiveSchedulesForSubject(existing.id);
  if (activeSchedules > 0) {
    return fail(
      "POLICY_DENIED",
      `Mata pelajaran ini masih digunakan oleh ${activeSchedules} jadwal aktif. Arsipkan atau ubah jadwal terkait terlebih dahulu.`
    );
  }

  await softArchiveSubjectRow(existing.id, user?.id ?? null);

  const membership = user?.memberships.find(
    (m) => m.serviceUnitId === parsed.data.serviceUnitId
  );
  if (membership) {
    await recordAuditLog({
      organizationId: membership.organizationId,
      serviceUnitId: parsed.data.serviceUnitId,
      actorId: user?.id ?? null,
      action: "SubjectArchived",
      entityType: "subject",
      entityId: existing.id,
      description: `Mengarsipkan mata pelajaran ${existing.name} (${existing.code}). Alasan: ${parsed.data.reason}`,
      metadata: { code: existing.code, reason: parsed.data.reason },
    });
  }

  return ok({ archived: true, serviceUnitId: existing.serviceUnitId });
}

