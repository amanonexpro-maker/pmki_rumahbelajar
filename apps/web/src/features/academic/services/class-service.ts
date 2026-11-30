import { recordAuditLog } from "@/features/audit";
import type { SessionUser } from "@/server/auth/session";
import { fail, ok, type ActionResult } from "@/server/contracts/result";
import {
  authorizeArchiveClass,
  authorizeCreateClass,
  authorizeUpdateClass,
} from "../permissions/academic-policy";
import {
  countActiveEnrollmentsByClassId,
  findClassRowById,
} from "../repositories/academic-repository";
import {
  archiveClassRow,
  insertClassWithMainTeacher,
  updateClassWithMainTeacher,
} from "../repositories/class-repository";
import {
  archiveClassSchema,
  manageCreateClassSchema,
  manageUpdateClassSchema,
} from "../validators/academic-validator";

export async function createManagedAcademicClass(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<{ id: string; serviceUnitId: string }>> {
  const parsed = manageCreateClassSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ?? "Data kelas tidak valid."
    );
  }

  const {
    serviceUnitId,
    academicYearId,
    name,
    category,
    capacity,
    roomName,
    mainTeacherId,
  } = parsed.data;

  const authz = authorizeCreateClass(user, serviceUnitId);
  if (!authz.success) return authz;
  const actor = user as SessionUser;

  const organizationId = actor.memberships[0]?.organizationId;
  if (!organizationId) {
    return fail("SCOPE_DENIED", "Lingkup organisasi tidak ditemukan.");
  }

  const inserted = await insertClassWithMainTeacher({
    organizationId,
    serviceUnitId,
    academicYearId,
    name: name.trim(),
    category,
    capacity,
    roomName: roomName?.trim() || null,
    mainTeacherId: mainTeacherId ?? null,
    actorId: actor.id,
  });

  await recordAuditLog({
    organizationId,
    serviceUnitId,
    actorId: actor.id,
    action: "ClassCreated",
    entityType: "class",
    entityId: inserted.id,
    description: `${actor.name} menambahkan kelas ${inserted.name} (Jenjang ${inserted.category}, kapasitas ${inserted.capacity}).`,
    metadata: {
      name: inserted.name,
      category: inserted.category,
      capacity: inserted.capacity,
      roomName: inserted.roomName,
    },
  });

  return ok({ id: inserted.id, serviceUnitId });
}

export async function updateManagedAcademicClass(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<{ id: string; serviceUnitId: string }>> {
  const parsed = manageUpdateClassSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ?? "Data pembaruan kelas tidak valid."
    );
  }

  const {
    classId,
    serviceUnitId,
    name,
    category,
    capacity,
    roomName,
    mainTeacherId,
  } = parsed.data;

  const authz = authorizeUpdateClass(user, serviceUnitId);
  if (!authz.success) return authz;
  const actor = user as SessionUser;

  const existing = await findClassRowById(classId);
  if (!existing || existing.serviceUnitId !== serviceUnitId) {
    return fail("RESOURCE_NOT_FOUND", "Data kelas tidak ditemukan.");
  }

  const enrolledCount = await countActiveEnrollmentsByClassId(classId);
  if (capacity < enrolledCount) {
    return fail(
      "VALIDATION_FAILED",
      `Kapasitas kelas tidak boleh kurang dari jumlah peserta didik aktif saat ini (${enrolledCount} peserta didik).`
    );
  }

  const updated = await updateClassWithMainTeacher({
    classId,
    serviceUnitId,
    academicYearId: existing.academicYearId,
    name: name.trim(),
    category,
    capacity,
    roomName: roomName?.trim() || null,
    mainTeacherId: mainTeacherId ?? null,
    actorId: actor.id,
  });

  if (!updated) {
    return fail("RESOURCE_NOT_FOUND", "Data kelas tidak ditemukan.");
  }

  await recordAuditLog({
    organizationId: existing.organizationId,
    serviceUnitId,
    actorId: actor.id,
    action: "ClassUpdated",
    entityType: "class",
    entityId: updated.id,
    description: `${actor.name} memperbarui kelas ${updated.name} (Jenjang ${updated.category}, kapasitas ${updated.capacity}).`,
    metadata: {
      name: updated.name,
      category: updated.category,
      capacity: updated.capacity,
      roomName: updated.roomName,
    },
  });

  return ok({ id: updated.id, serviceUnitId });
}

export async function archiveManagedAcademicClass(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<{ archived: true; serviceUnitId: string }>> {
  const parsed = archiveClassSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ?? "Data arsip kelas tidak valid."
    );
  }

  const { classId, serviceUnitId, reason } = parsed.data;
  const authz = authorizeArchiveClass(user, serviceUnitId);
  if (!authz.success) return authz;
  const actor = user as SessionUser;

  const existing = await findClassRowById(classId);
  if (!existing || existing.serviceUnitId !== serviceUnitId) {
    return fail("RESOURCE_NOT_FOUND", "Data kelas tidak ditemukan.");
  }

  const enrolledCount = await countActiveEnrollmentsByClassId(classId);
  if (enrolledCount > 0) {
    return fail(
      "POLICY_DENIED",
      `Kelas masih memiliki ${enrolledCount} peserta didik aktif. Pindahkan peserta didik terlebih dahulu sebelum mengarsipkan kelas.`
    );
  }

  const archived = await archiveClassRow({
    classId,
    serviceUnitId,
    actorId: actor.id,
  });

  if (!archived) {
    return fail("RESOURCE_NOT_FOUND", "Data kelas tidak ditemukan.");
  }

  await recordAuditLog({
    organizationId: existing.organizationId,
    serviceUnitId,
    actorId: actor.id,
    action: "ClassArchived",
    entityType: "class",
    entityId: archived.id,
    description: `${actor.name} mengarsipkan kelas ${archived.name}. Alasan: ${reason}.`,
    metadata: { name: archived.name, reason },
  });

  return ok({ archived: true, serviceUnitId });
}

