import { recordAuditLog } from "@/features/audit";
import type { SessionUser } from "@/server/auth/session";
import { fail, ok, type ActionResult } from "@/server/contracts/result";
import {
  authorizeCreateTeacher,
  authorizeUpdateTeacher,
  canReadTeachers,
} from "../permissions/academic-policy";
import {
  findAllTeachersByServiceUnit,
  findPublicActiveTeachersByServiceUnit,
  findTeacherById,
  insertTeacher,
  syncTeacherRowsByUserId,
  updateTeacherRow,
} from "../repositories/teacher-repository";
import {
  createTeacherSchema,
  updateTeacherSchema,
} from "../validators/academic-validator";

export interface TeacherDirectoryItemDTO {
  id: string;
  userId: string | null;
  serviceUnitId: string;
  name: string;
  phone: string | null;
  email: string | null;
  originSchool: string | null;
  isCoordinator: boolean;
  active: boolean;
}

function mapTeacherRow(
  row: Awaited<ReturnType<typeof insertTeacher>>
): TeacherDirectoryItemDTO {
  return {
    id: row.id,
    userId: row.userId ?? null,
    serviceUnitId: row.serviceUnitId,
    name: row.name,
    phone: row.phone ?? null,
    email: row.email ?? null,
    originSchool: row.originSchool ?? null,
    isCoordinator: row.isCoordinator,
    active: row.active,
  };
}

export async function listTeachersForManagement(
  user: SessionUser | null | undefined,
  serviceUnitId: string
): Promise<ActionResult<TeacherDirectoryItemDTO[]>> {
  if (!user) {
    return fail("UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }
  if (!canReadTeachers(user, serviceUnitId)) {
    return fail(
      "PERMISSION_DENIED",
      "Anda tidak memiliki akses untuk melihat daftar pengajar."
    );
  }
  const rows = await findAllTeachersByServiceUnit(serviceUnitId);
  return ok(rows.map(mapTeacherRow));
}

export async function createAcademicTeacher(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<TeacherDirectoryItemDTO>> {
  const parsed = createTeacherSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ?? "Data pengajar tidak valid."
    );
  }

  const {
    serviceUnitId,
    name,
    phone,
    email,
    originSchool,
    isCoordinator,
    userId,
  } = parsed.data;

  const authz = authorizeCreateTeacher(user, serviceUnitId);
  if (!authz.success) return authz;
  const actor = user as SessionUser;

  const organizationId = actor.memberships[0]?.organizationId;
  if (!organizationId) {
    return fail("SCOPE_DENIED", "Lingkup organisasi tidak ditemukan.");
  }

  const inserted = await insertTeacher({
    organizationId,
    serviceUnitId,
    userId: userId ?? null,
    name: name.trim(),
    phone: phone?.trim() || null,
    email: email?.trim() || null,
    originSchool: originSchool?.trim() || null,
    isCoordinator,
    actorId: actor.id,
  });

  await recordAuditLog({
    organizationId,
    serviceUnitId,
    actorId: actor.id,
    action: "TeacherCreated",
    entityType: "teacher",
    entityId: inserted.id,
    description: `${actor.name} menambahkan data pengajar ${inserted.name}.`,
    metadata: {
      originSchool: inserted.originSchool,
      isCoordinator: inserted.isCoordinator,
    },
  });

  return ok(mapTeacherRow(inserted));
}

export async function updateAcademicTeacher(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<TeacherDirectoryItemDTO>> {
  const parsed = updateTeacherSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ?? "Data pembaruan pengajar tidak valid."
    );
  }

  const {
    teacherId,
    serviceUnitId,
    userId,
    name,
    phone,
    email,
    originSchool,
    isCoordinator,
    active,
    reason,
  } = parsed.data;

  const authz = authorizeUpdateTeacher(user, serviceUnitId);
  if (!authz.success) return authz;
  const actor = user as SessionUser;

  const existing = await findTeacherById(teacherId);
  if (!existing || existing.serviceUnitId !== serviceUnitId) {
    return fail("RESOURCE_NOT_FOUND", "Data pengajar tidak ditemukan.");
  }

  const cleanReason = reason?.trim() || null;
  if (existing.active && !active && (!cleanReason || cleanReason.length < 5)) {
    return fail(
      "VALIDATION_FAILED",
      "Alasan penonaktifan pengajar wajib diisi minimal 5 karakter."
    );
  }

  const updated = await updateTeacherRow({
    teacherId,
    userId,
    name: name.trim(),
    phone: phone?.trim() || null,
    email: email?.trim() || null,
    originSchool: originSchool?.trim() || null,
    isCoordinator,
    active,
    actorId: actor.id,
  });

  if (!updated) {
    return fail("RESOURCE_NOT_FOUND", "Data pengajar tidak ditemukan.");
  }

  await recordAuditLog({
    organizationId: existing.organizationId,
    serviceUnitId,
    actorId: actor.id,
    action: "TeacherUpdated",
    entityType: "teacher",
    entityId: updated.id,
    description: `${actor.name} memperbarui data pengajar ${updated.name} (${updated.active ? "Aktif" : "Nonaktif"})${cleanReason ? `. Alasan: ${cleanReason}` : ""}.`,
    metadata: {
      originSchool: updated.originSchool,
      isCoordinator: updated.isCoordinator,
      active: updated.active,
      ...(cleanReason ? { reason: cleanReason } : {}),
    },
  });

  return ok(mapTeacherRow(updated));
}


/**
 * Cross-domain synchronization hook called by `identity` when a user updates
 * their own profile or when an admin activates/deactivates their account.
 */
export async function syncTeacherByUserId(input: {
  userId: string;
  name?: string;
  phone?: string | null;
  originSchool?: string | null;
  active?: boolean;
  actorId: string;
}): Promise<void> {
  await syncTeacherRowsByUserId(input);
}

export interface PublicActiveTeacherDTO {
  id: string;
  userId: string | null;
  name: string;
  originSchool: string | null;
  isCoordinator: boolean;
}

export async function listPublicActiveTeachersForUnit(
  serviceUnitId: string
): Promise<PublicActiveTeacherDTO[]> {
  const rows = await findPublicActiveTeachersByServiceUnit(serviceUnitId);
  return rows.map((row) => ({
    id: row.id,
    userId: row.userId ?? null,
    name: row.name,
    originSchool: row.originSchool ?? null,
    isCoordinator: row.isCoordinator,
  }));
}
