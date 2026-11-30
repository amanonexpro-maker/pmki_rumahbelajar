import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { classes, schedules, subjects, teachers } from "@/db/schema";
import type { ManagedScheduleDTO } from "../types/academic-types";

/**
 * Schedule Repository — Persistence ONLY (11 §23, 04 §12).
 */
export async function findSchedulesByUnit(
  serviceUnitId: string,
  options?: { activeOnly?: boolean; academicYearId?: string }
): Promise<ManagedScheduleDTO[]> {
  const conditions = [
    eq(schedules.serviceUnitId, serviceUnitId),
    isNull(schedules.archivedAt),
    isNull(classes.archivedAt),
    isNull(subjects.archivedAt),
    isNull(teachers.archivedAt),
  ];

  if (options?.activeOnly) {
    conditions.push(eq(schedules.active, true));
    conditions.push(eq(classes.active, true));
    conditions.push(eq(subjects.active, true));
    conditions.push(eq(teachers.active, true));
  }

  if (options?.academicYearId) {
    conditions.push(eq(classes.academicYearId, options.academicYearId));
  }

  return db
    .select({
      id: schedules.id,
      serviceUnitId: schedules.serviceUnitId,
      classId: schedules.classId,
      className: classes.name,
      classCategory: classes.category,
      subjectId: schedules.subjectId,
      subjectCode: subjects.code,
      subjectName: subjects.name,
      teacherId: schedules.teacherId,
      teacherName: teachers.name,
      dayOfWeek: schedules.dayOfWeek,
      startTime: schedules.startTime,
      endTime: schedules.endTime,
      location: schedules.location,
      active: schedules.active,
    })
    .from(schedules)
    .innerJoin(classes, eq(schedules.classId, classes.id))
    .innerJoin(subjects, eq(schedules.subjectId, subjects.id))
    .innerJoin(teachers, eq(schedules.teacherId, teachers.id))
    .where(and(...conditions))
    .orderBy(desc(schedules.active), asc(schedules.startTime), asc(classes.name));
}

export async function findScheduleById(scheduleId: string) {
  const [row] = await db
    .select()
    .from(schedules)
    .where(and(eq(schedules.id, scheduleId), isNull(schedules.archivedAt)))
    .limit(1);
  return row ?? null;
}

export async function insertManagedSchedule(input: {
  serviceUnitId: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  location: string | null;
  actorId: string | null;
}) {
  const [inserted] = await db
    .insert(schedules)
    .values({
      serviceUnitId: input.serviceUnitId,
      classId: input.classId,
      subjectId: input.subjectId,
      teacherId: input.teacherId,
      dayOfWeek: input.dayOfWeek,
      startTime: input.startTime,
      endTime: input.endTime,
      location: input.location,
      active: true,
      createdBy: input.actorId,
      updatedBy: input.actorId,
    })
    .returning();
  return inserted;
}

export async function updateManagedScheduleRow(input: {
  scheduleId: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  location: string | null;
  active: boolean;
  actorId: string | null;
}) {
  const [updated] = await db
    .update(schedules)
    .set({
      classId: input.classId,
      subjectId: input.subjectId,
      teacherId: input.teacherId,
      dayOfWeek: input.dayOfWeek,
      startTime: input.startTime,
      endTime: input.endTime,
      location: input.location,
      active: input.active,
      updatedBy: input.actorId,
      updatedAt: new Date(),
    })
    .where(eq(schedules.id, input.scheduleId))
    .returning();
  return updated ?? null;
}

export async function softArchiveScheduleRow(
  scheduleId: string,
  actorId: string | null
) {
  const now = new Date();
  const [archived] = await db
    .update(schedules)
    .set({
      active: false,
      archivedAt: now,
      archivedBy: actorId,
      updatedBy: actorId,
      updatedAt: now,
    })
    .where(eq(schedules.id, scheduleId))
    .returning();
  return archived ?? null;
}

