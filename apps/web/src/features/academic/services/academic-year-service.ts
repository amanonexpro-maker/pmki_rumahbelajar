import { recordAuditLog } from "@/features/audit";
import type { SessionUser } from "@/server/auth/session";
import { fail, ok, type ActionResult } from "@/server/contracts/result";
import { authorizeManageAcademicYears } from "../permissions/academic-policy";
import {
  activateAcademicYearTransaction,
  archiveAcademicYearRow,
  findAcademicYearById,
  insertAcademicYear,
  updateAcademicYearRow,
} from "../repositories/academic-year-repository";
import type { AcademicYearDTO } from "../types/academic-types";
import {
  academicYearIdActionSchema,
  createAcademicYearSchema,
  updateAcademicYearSchema,
} from "../validators/academic-validator";

function mapAcademicYearRow(
  row: Awaited<ReturnType<typeof insertAcademicYear>>
): AcademicYearDTO {
  return {
    id: row.id,
    serviceUnitId: row.serviceUnitId,
    name: row.name,
    startDate: row.startDate,
    endDate: row.endDate,
    active: row.active,
  };
}

export async function createAcademicYear(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<AcademicYearDTO>> {
  const parsed = createAcademicYearSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ?? "Data tahun ajaran tidak valid."
    );
  }

  const { serviceUnitId, name, startDate, endDate, setActive } = parsed.data;
  const authz = authorizeManageAcademicYears(user, serviceUnitId);
  if (!authz.success) return authz;
  const actor = user as SessionUser;

  const inserted = await insertAcademicYear({
    serviceUnitId,
    name: name.trim(),
    startDate,
    endDate,
    active: setActive,
    actorId: actor.id,
  });

  await recordAuditLog({
    organizationId: actor.memberships[0]?.organizationId ?? null,
    serviceUnitId,
    actorId: actor.id,
    action: "AcademicYearCreated",
    entityType: "academic_year",
    entityId: inserted.id,
    description: `${actor.name} menambahkan Tahun Ajaran ${inserted.name}${inserted.active ? " dan menetapkannya sebagai aktif" : ""}.`,
    metadata: {
      name: inserted.name,
      startDate: inserted.startDate,
      endDate: inserted.endDate,
      active: inserted.active,
    },
  });

  return ok(mapAcademicYearRow(inserted));
}

export async function updateAcademicYear(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<AcademicYearDTO>> {
  const parsed = updateAcademicYearSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ?? "Data pembaruan tahun ajaran tidak valid."
    );
  }

  const { academicYearId, serviceUnitId, name, startDate, endDate } =
    parsed.data;
  const authz = authorizeManageAcademicYears(user, serviceUnitId);
  if (!authz.success) return authz;
  const actor = user as SessionUser;

  const existing = await findAcademicYearById(academicYearId);
  if (!existing || existing.serviceUnitId !== serviceUnitId) {
    return fail("RESOURCE_NOT_FOUND", "Tahun ajaran tidak ditemukan.");
  }

  const updated = await updateAcademicYearRow({
    academicYearId,
    name: name.trim(),
    startDate,
    endDate,
    actorId: actor.id,
  });

  if (!updated) {
    return fail("RESOURCE_NOT_FOUND", "Tahun ajaran tidak ditemukan.");
  }

  await recordAuditLog({
    organizationId: actor.memberships[0]?.organizationId ?? null,
    serviceUnitId,
    actorId: actor.id,
    action: "AcademicYearUpdated",
    entityType: "academic_year",
    entityId: updated.id,
    description: `${actor.name} memperbarui Tahun Ajaran ${updated.name}.`,
    metadata: {
      name: updated.name,
      startDate: updated.startDate,
      endDate: updated.endDate,
    },
  });

  return ok(mapAcademicYearRow(updated));
}

export async function activateAcademicYear(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<AcademicYearDTO>> {
  const parsed = academicYearIdActionSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ?? "Data tahun ajaran tidak valid."
    );
  }

  const { academicYearId, serviceUnitId } = parsed.data;
  const authz = authorizeManageAcademicYears(user, serviceUnitId);
  if (!authz.success) return authz;
  const actor = user as SessionUser;

  const activated = await activateAcademicYearTransaction({
    serviceUnitId,
    academicYearId,
    actorId: actor.id,
  });

  if (!activated) {
    return fail("RESOURCE_NOT_FOUND", "Tahun ajaran tidak ditemukan.");
  }

  await recordAuditLog({
    organizationId: actor.memberships[0]?.organizationId ?? null,
    serviceUnitId,
    actorId: actor.id,
    action: "AcademicYearActivated",
    entityType: "academic_year",
    entityId: activated.id,
    description: `${actor.name} menetapkan Tahun Ajaran ${activated.name} sebagai tahun ajaran aktif.`,
    metadata: { name: activated.name },
  });

  return ok(mapAcademicYearRow(activated));
}

export async function archiveAcademicYear(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<{ archived: true }>> {
  const parsed = academicYearIdActionSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ?? "Data tahun ajaran tidak valid."
    );
  }

  const { academicYearId, serviceUnitId } = parsed.data;
  const authz = authorizeManageAcademicYears(user, serviceUnitId);
  if (!authz.success) return authz;
  const actor = user as SessionUser;

  const existing = await findAcademicYearById(academicYearId);
  if (!existing || existing.serviceUnitId !== serviceUnitId) {
    return fail("RESOURCE_NOT_FOUND", "Tahun ajaran tidak ditemukan.");
  }

  if (existing.active) {
    return fail(
      "POLICY_DENIED",
      "Tahun ajaran yang sedang aktif tidak dapat diarsipkan. Aktifkan tahun ajaran lain terlebih dahulu."
    );
  }

  const archived = await archiveAcademicYearRow({
    academicYearId,
    actorId: actor.id,
  });

  if (!archived) {
    return fail("RESOURCE_NOT_FOUND", "Tahun ajaran tidak ditemukan.");
  }

  await recordAuditLog({
    organizationId: actor.memberships[0]?.organizationId ?? null,
    serviceUnitId,
    actorId: actor.id,
    action: "AcademicYearArchived",
    entityType: "academic_year",
    entityId: archived.id,
    description: `${actor.name} mengarsipkan Tahun Ajaran ${archived.name}.`,
    metadata: { name: archived.name },
  });

  return ok({ archived: true });
}

