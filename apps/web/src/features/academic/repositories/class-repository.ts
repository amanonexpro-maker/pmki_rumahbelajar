import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { classes, teacherAssignments } from "@/db/schema";

export async function insertClassWithMainTeacher(input: {
  organizationId: string;
  serviceUnitId: string;
  academicYearId: string;
  name: string;
  category: string;
  capacity: number;
  roomName: string | null;
  mainTeacherId: string | null;
  actorId: string;
}) {
  return db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(classes)
      .values({
        organizationId: input.organizationId,
        serviceUnitId: input.serviceUnitId,
        academicYearId: input.academicYearId,
        name: input.name,
        category: input.category,
        capacity: input.capacity,
        roomName: input.roomName,
        active: true,
        createdBy: input.actorId,
        updatedBy: input.actorId,
      })
      .returning();

    if (input.mainTeacherId) {
      await tx
        .insert(teacherAssignments)
        .values({
          teacherId: input.mainTeacherId,
          classId: inserted.id,
          academicYearId: input.academicYearId,
          isMainTeacher: true,
          createdBy: input.actorId,
          updatedBy: input.actorId,
        })
        .onConflictDoUpdate({
          target: [
            teacherAssignments.teacherId,
            teacherAssignments.classId,
            teacherAssignments.academicYearId,
          ],
          set: {
            isMainTeacher: true,
            updatedAt: new Date(),
            updatedBy: input.actorId,
          },
        });
    }

    return inserted;
  });
}

export async function updateClassWithMainTeacher(input: {
  classId: string;
  serviceUnitId: string;
  academicYearId: string;
  name: string;
  category: string;
  capacity: number;
  roomName: string | null;
  mainTeacherId: string | null;
  actorId: string;
}) {
  return db.transaction(async (tx) => {
    const now = new Date();
    const [updated] = await tx
      .update(classes)
      .set({
        name: input.name,
        category: input.category,
        capacity: input.capacity,
        roomName: input.roomName,
        updatedAt: now,
        updatedBy: input.actorId,
      })
      .where(
        and(
          eq(classes.id, input.classId),
          eq(classes.serviceUnitId, input.serviceUnitId),
          isNull(classes.archivedAt)
        )
      )
      .returning();

    if (!updated) return null;

    await tx
      .update(teacherAssignments)
      .set({
        isMainTeacher: false,
        updatedAt: now,
        updatedBy: input.actorId,
      })
      .where(
        and(
          eq(teacherAssignments.classId, input.classId),
          eq(teacherAssignments.academicYearId, input.academicYearId)
        )
      );

    if (input.mainTeacherId) {
      await tx
        .insert(teacherAssignments)
        .values({
          teacherId: input.mainTeacherId,
          classId: input.classId,
          academicYearId: input.academicYearId,
          isMainTeacher: true,
          createdBy: input.actorId,
          updatedBy: input.actorId,
        })
        .onConflictDoUpdate({
          target: [
            teacherAssignments.teacherId,
            teacherAssignments.classId,
            teacherAssignments.academicYearId,
          ],
          set: {
            isMainTeacher: true,
            updatedAt: now,
            updatedBy: input.actorId,
          },
        });
    }

    return updated;
  });
}

export async function archiveClassRow(input: {
  classId: string;
  serviceUnitId: string;
  actorId: string;
}) {
  const now = new Date();
  const [archived] = await db
    .update(classes)
    .set({
      active: false,
      archivedAt: now,
      archivedBy: input.actorId,
      updatedAt: now,
      updatedBy: input.actorId,
    })
    .where(
      and(
        eq(classes.id, input.classId),
        eq(classes.serviceUnitId, input.serviceUnitId),
        isNull(classes.archivedAt)
      )
    )
    .returning();
  return archived ?? null;
}

