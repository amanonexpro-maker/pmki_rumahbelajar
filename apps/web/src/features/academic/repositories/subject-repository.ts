import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { schedules, subjects } from "@/db/schema";

/**
 * Subject Repository — Persistence ONLY (11 §23, 04 §12).
 */
export async function findSubjectsByUnit(serviceUnitId: string) {
  return db
    .select({
      id: subjects.id,
      serviceUnitId: subjects.serviceUnitId,
      code: subjects.code,
      name: subjects.name,
      description: subjects.description,
      active: subjects.active,
    })
    .from(subjects)
    .where(
      and(eq(subjects.serviceUnitId, serviceUnitId), isNull(subjects.archivedAt))
    )
    .orderBy(desc(subjects.active), asc(subjects.name));
}

export async function findActiveSubjectsByUnit(serviceUnitId: string) {
  return db
    .select({
      id: subjects.id,
      serviceUnitId: subjects.serviceUnitId,
      code: subjects.code,
      name: subjects.name,
      description: subjects.description,
      active: subjects.active,
    })
    .from(subjects)
    .where(
      and(
        eq(subjects.serviceUnitId, serviceUnitId),
        eq(subjects.active, true),
        isNull(subjects.archivedAt)
      )
    )
    .orderBy(asc(subjects.createdAt), asc(subjects.name));
}

export async function findSubjectById(subjectId: string) {
  const [row] = await db
    .select()
    .from(subjects)
    .where(and(eq(subjects.id, subjectId), isNull(subjects.archivedAt)))
    .limit(1);
  return row ?? null;
}

export async function findSubjectByCodeInUnit(
  serviceUnitId: string,
  code: string
) {
  const [row] = await db
    .select({ id: subjects.id })
    .from(subjects)
    .where(
      and(
        eq(subjects.serviceUnitId, serviceUnitId),
        eq(subjects.code, code),
        isNull(subjects.archivedAt)
      )
    )
    .limit(1);
  return row ?? null;
}

export async function countActiveSchedulesForSubject(subjectId: string) {
  const rows = await db
    .select({ id: schedules.id })
    .from(schedules)
    .where(
      and(
        eq(schedules.subjectId, subjectId),
        eq(schedules.active, true),
        isNull(schedules.archivedAt)
      )
    );
  return rows.length;
}

export async function insertManagedSubject(input: {
  serviceUnitId: string;
  code: string;
  name: string;
  description: string | null;
  active: boolean;
  actorId: string | null;
}) {
  const [inserted] = await db
    .insert(subjects)
    .values({
      serviceUnitId: input.serviceUnitId,
      code: input.code,
      name: input.name,
      description: input.description,
      active: input.active,
      createdBy: input.actorId,
      updatedBy: input.actorId,
    })
    .returning();
  return inserted;
}

export async function updateManagedSubjectRow(input: {
  subjectId: string;
  code: string;
  name: string;
  description: string | null;
  active: boolean;
  actorId: string | null;
}) {
  const [updated] = await db
    .update(subjects)
    .set({
      code: input.code,
      name: input.name,
      description: input.description,
      active: input.active,
      updatedBy: input.actorId,
      updatedAt: new Date(),
    })
    .where(eq(subjects.id, input.subjectId))
    .returning();
  return updated ?? null;
}

export async function softArchiveSubjectRow(
  subjectId: string,
  actorId: string | null
) {
  const now = new Date();
  const [archived] = await db
    .update(subjects)
    .set({
      active: false,
      archivedAt: now,
      archivedBy: actorId,
      updatedBy: actorId,
      updatedAt: now,
    })
    .where(eq(subjects.id, subjectId))
    .returning();
  return archived ?? null;
}

