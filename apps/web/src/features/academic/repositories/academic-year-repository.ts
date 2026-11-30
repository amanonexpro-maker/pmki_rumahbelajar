import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { academicYears } from "@/db/schema";

export async function findAcademicYearById(academicYearId: string) {
  const [row] = await db
    .select()
    .from(academicYears)
    .where(
      and(eq(academicYears.id, academicYearId), isNull(academicYears.archivedAt))
    )
    .limit(1);
  return row ?? null;
}

export async function insertAcademicYear(input: {
  serviceUnitId: string;
  name: string;
  startDate: string;
  endDate: string;
  active: boolean;
  actorId: string;
}) {
  return db.transaction(async (tx) => {
    if (input.active) {
      await tx
        .update(academicYears)
        .set({
          active: false,
          updatedAt: new Date(),
          updatedBy: input.actorId,
        })
        .where(
          and(
            eq(academicYears.serviceUnitId, input.serviceUnitId),
            isNull(academicYears.archivedAt)
          )
        );
    }

    const [inserted] = await tx
      .insert(academicYears)
      .values({
        serviceUnitId: input.serviceUnitId,
        name: input.name,
        startDate: input.startDate,
        endDate: input.endDate,
        active: input.active,
        createdBy: input.actorId,
        updatedBy: input.actorId,
      })
      .returning();

    return inserted;
  });
}

export async function updateAcademicYearRow(input: {
  academicYearId: string;
  name: string;
  startDate: string;
  endDate: string;
  actorId: string;
}) {
  const [updated] = await db
    .update(academicYears)
    .set({
      name: input.name,
      startDate: input.startDate,
      endDate: input.endDate,
      updatedAt: new Date(),
      updatedBy: input.actorId,
    })
    .where(
      and(
        eq(academicYears.id, input.academicYearId),
        isNull(academicYears.archivedAt)
      )
    )
    .returning();
  return updated ?? null;
}

export async function activateAcademicYearTransaction(input: {
  serviceUnitId: string;
  academicYearId: string;
  actorId: string;
}) {
  return db.transaction(async (tx) => {
    const now = new Date();
    await tx
      .update(academicYears)
      .set({
        active: false,
        updatedAt: now,
        updatedBy: input.actorId,
      })
      .where(
        and(
          eq(academicYears.serviceUnitId, input.serviceUnitId),
          isNull(academicYears.archivedAt)
        )
      );

    const [activated] = await tx
      .update(academicYears)
      .set({
        active: true,
        updatedAt: now,
        updatedBy: input.actorId,
      })
      .where(
        and(
          eq(academicYears.id, input.academicYearId),
          eq(academicYears.serviceUnitId, input.serviceUnitId),
          isNull(academicYears.archivedAt)
        )
      )
      .returning();

    return activated ?? null;
  });
}

export async function archiveAcademicYearRow(input: {
  academicYearId: string;
  actorId: string;
}) {
  const now = new Date();
  const [archived] = await db
    .update(academicYears)
    .set({
      active: false,
      archivedAt: now,
      archivedBy: input.actorId,
      updatedAt: now,
      updatedBy: input.actorId,
    })
    .where(
      and(
        eq(academicYears.id, input.academicYearId),
        isNull(academicYears.archivedAt)
      )
    )
    .returning();
  return archived ?? null;
}

