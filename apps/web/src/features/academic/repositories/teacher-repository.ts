import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { teachers } from "@/db/schema";

export async function findAllTeachersByServiceUnit(serviceUnitId: string) {
  return db
    .select()
    .from(teachers)
    .where(
      and(
        eq(teachers.serviceUnitId, serviceUnitId),
        isNull(teachers.archivedAt)
      )
    )
    .orderBy(desc(teachers.active), asc(teachers.name));
}

export async function findTeacherById(teacherId: string) {
  const [row] = await db
    .select()
    .from(teachers)
    .where(and(eq(teachers.id, teacherId), isNull(teachers.archivedAt)))
    .limit(1);
  return row ?? null;
}

export async function insertTeacher(input: {
  organizationId: string;
  serviceUnitId: string;
  userId?: string | null;
  name: string;
  phone: string | null;
  email: string | null;
  originSchool: string | null;
  isCoordinator: boolean;
  actorId: string;
}) {
  const [inserted] = await db
    .insert(teachers)
    .values({
      organizationId: input.organizationId,
      serviceUnitId: input.serviceUnitId,
      userId: input.userId ?? null,
      name: input.name,
      phone: input.phone,
      email: input.email,
      originSchool: input.originSchool,
      isCoordinator: input.isCoordinator,
      active: true,
      createdBy: input.actorId,
      updatedBy: input.actorId,
    })
    .returning();
  return inserted;
}

export async function updateTeacherRow(input: {
  teacherId: string;
  userId?: string | null;
  name: string;
  phone: string | null;
  email: string | null;
  originSchool: string | null;
  isCoordinator: boolean;
  active: boolean;
  actorId: string;
}) {
  const [updated] = await db
    .update(teachers)
    .set({
      ...(input.userId !== undefined ? { userId: input.userId } : {}),
      name: input.name,
      phone: input.phone,
      email: input.email,
      originSchool: input.originSchool,
      isCoordinator: input.isCoordinator,
      active: input.active,
      updatedAt: new Date(),
      updatedBy: input.actorId,
    })
    .where(and(eq(teachers.id, input.teacherId), isNull(teachers.archivedAt)))
    .returning();
  return updated ?? null;
}


export async function syncTeacherRowsByUserId(input: {
  userId: string;
  name?: string;
  phone?: string | null;
  originSchool?: string | null;
  active?: boolean;
  actorId: string;
}) {
  const updates: Record<string, unknown> = {
    updatedAt: new Date(),
    updatedBy: input.actorId,
  };
  if (input.name !== undefined) updates.name = input.name;
  if (input.phone !== undefined) updates.phone = input.phone;
  if (input.originSchool !== undefined) updates.originSchool = input.originSchool;
  if (input.active !== undefined) updates.active = input.active;

  await db
    .update(teachers)
    .set(updates)
    .where(and(eq(teachers.userId, input.userId), isNull(teachers.archivedAt)));
}

/**
 * Privacy-safe public read query for active teachers in a service unit.
 * NEVER selects `phone` or `email`.
 */
export async function findPublicActiveTeachersByServiceUnit(
  serviceUnitId: string
) {
  return db
    .select({
      id: teachers.id,
      userId: teachers.userId,
      name: teachers.name,
      originSchool: teachers.originSchool,
      isCoordinator: teachers.isCoordinator,
    })
    .from(teachers)
    .where(
      and(
        eq(teachers.serviceUnitId, serviceUnitId),
        eq(teachers.active, true),
        isNull(teachers.archivedAt)
      )
    )
    .orderBy(desc(teachers.isCoordinator), asc(teachers.name));
}
