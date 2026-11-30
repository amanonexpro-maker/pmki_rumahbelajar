import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import {
  staffAttendanceRecords,
  type StaffAttendanceRecordRow,
} from "@/db/schema";
import type {
  StaffAttendanceStatus,
  StaffAttendanceVerificationMethod,
} from "../types/staff-attendance-types";

export interface UpsertStaffAttendanceInput {
  organizationId: string;
  serviceUnitId: string;
  userId: string;
  attendanceDate: string;
  status: StaffAttendanceStatus;
  note: string | null;
  verificationMethod: StaffAttendanceVerificationMethod;
  distanceMeters: number | null;
  recordedBy: string;
}

export async function upsertStaffAttendanceRecord(
  input: UpsertStaffAttendanceInput
): Promise<StaffAttendanceRecordRow> {
  const now = new Date();

  const [row] = await db
    .insert(staffAttendanceRecords)
    .values({
      organizationId: input.organizationId,
      serviceUnitId: input.serviceUnitId,
      userId: input.userId,
      attendanceDate: input.attendanceDate,
      status: input.status,
      note: input.note,
      verificationMethod: input.verificationMethod,
      distanceMeters: input.distanceMeters,
      checkedInAt: now,
      recordedBy: input.recordedBy,
      createdBy: input.recordedBy,
      updatedBy: input.recordedBy,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [
        staffAttendanceRecords.serviceUnitId,
        staffAttendanceRecords.userId,
        staffAttendanceRecords.attendanceDate,
      ],
      set: {
        status: input.status,
        note: input.note,
        verificationMethod: input.verificationMethod,
        distanceMeters: input.distanceMeters,
        checkedInAt: now,
        recordedBy: input.recordedBy,
        updatedBy: input.recordedBy,
        updatedAt: now,
      },
    })
    .returning();

  return row;
}

export async function findStaffAttendanceByUnitAndDate(
  serviceUnitId: string,
  attendanceDate: string
): Promise<StaffAttendanceRecordRow[]> {
  return db
    .select()
    .from(staffAttendanceRecords)
    .where(
      and(
        eq(staffAttendanceRecords.serviceUnitId, serviceUnitId),
        eq(staffAttendanceRecords.attendanceDate, attendanceDate)
      )
    )
    .orderBy(desc(staffAttendanceRecords.checkedInAt));
}

export async function findStaffAttendanceByUnitUserAndDate(
  serviceUnitId: string,
  userId: string,
  attendanceDate: string
): Promise<StaffAttendanceRecordRow | null> {
  const [row] = await db
    .select()
    .from(staffAttendanceRecords)
    .where(
      and(
        eq(staffAttendanceRecords.serviceUnitId, serviceUnitId),
        eq(staffAttendanceRecords.userId, userId),
        eq(staffAttendanceRecords.attendanceDate, attendanceDate)
      )
    )
    .limit(1);

  return row ?? null;
}

