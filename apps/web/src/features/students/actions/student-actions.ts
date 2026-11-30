"use server";

import { revalidatePath } from "next/cache";
import { getCurrentSession } from "@/server/auth/session";
import type { ActionResult } from "@/server/contracts/result";
import type { RegistrationStatus } from "@/lib/status";
import { placeStudentInClass } from "../services/placement-service";
import {
  submitPublicRegistration,
  verifyStudentRegistration,
} from "../services/registration-service";
import {
  archiveStudent,
  archiveStudentsBulk,
  restoreStudent,
  restoreStudentsBulk,
  updateStudentProfile,
} from "../services/student-service";

/**
 * Thin Server Actions for Students Domain (09 §6–8).
 * Zod validation, RBAC, scope, policy, and audit happen inside Domain Services.
 */
function revalidateStudentPublicConsumers() {
  revalidatePath("/");
  revalidatePath("/program");
}

export async function submitPublicRegistrationAction(
  payload: unknown
): Promise<
  ActionResult<{
    studentId: string;
    registrationNumber: string;
    fullName: string;
    registrationStatus: RegistrationStatus;
  }>
> {
  const session = await getCurrentSession();
  const result = await submitPublicRegistration(payload, session);
  if (result.success) {
    revalidatePath("/workspace/students");
    revalidatePath("/workspace");
    revalidateStudentPublicConsumers();
  }
  return result;
}

export async function verifyStudentRegistrationAction(
  payload: unknown
): Promise<
  ActionResult<{
    studentId: string;
    previousStatus: RegistrationStatus;
    newStatus: RegistrationStatus;
  }>
> {
  const session = await getCurrentSession();
  const result = await verifyStudentRegistration(session, payload);
  if (result.success) {
    revalidatePath("/workspace/students");
    revalidatePath(`/workspace/students/${result.data.studentId}`);
    revalidatePath("/workspace");
    revalidateStudentPublicConsumers();
  }
  return result;
}

export async function placeStudentInClassAction(
  payload: unknown
): Promise<
  ActionResult<{
    studentId: string;
    classId: string;
    className: string;
    registrationStatus: RegistrationStatus;
    remainingSeats: number;
  }>
> {
  const session = await getCurrentSession();
  const result = await placeStudentInClass(session, payload);
  if (result.success) {
    revalidatePath("/workspace/students");
    revalidatePath(`/workspace/students/${result.data.studentId}`);
    revalidatePath("/workspace");
    revalidatePath("/workspace/academic");
    revalidateStudentPublicConsumers();
  }
  return result;
}

export async function updateStudentProfileAction(
  payload: unknown
): Promise<ActionResult<{ studentId: string }>> {
  const session = await getCurrentSession();
  const result = await updateStudentProfile(session, payload);
  if (result.success) {
    revalidatePath("/workspace/students");
    revalidatePath(`/workspace/students/${result.data.studentId}`);
  }
  return result;
}

export async function archiveStudentAction(
  payload: unknown
): Promise<ActionResult<{ studentId: string; fullName: string }>> {
  const session = await getCurrentSession();
  const result = await archiveStudent(session, payload);
  if (result.success) {
    revalidatePath("/workspace/students");
    revalidatePath(`/workspace/students/${result.data.studentId}`);
    revalidatePath("/workspace");
    revalidateStudentPublicConsumers();
  }
  return result;
}

export async function archiveStudentsBulkAction(
  payload: unknown
): Promise<ActionResult<{ archivedCount: number; archivedIds: string[] }>> {
  const session = await getCurrentSession();
  const result = await archiveStudentsBulk(session, payload);
  if (result.success) {
    revalidatePath("/workspace/students");
    revalidatePath("/workspace");
    revalidateStudentPublicConsumers();
  }
  return result;
}

export async function restoreStudentAction(
  payload: unknown
): Promise<ActionResult<{ studentId: string; fullName: string }>> {
  const session = await getCurrentSession();
  const result = await restoreStudent(session, payload);
  if (result.success) {
    revalidatePath("/workspace/students");
    revalidatePath(`/workspace/students/${result.data.studentId}`);
    revalidatePath("/workspace");
    revalidateStudentPublicConsumers();
  }
  return result;
}

export async function restoreStudentsBulkAction(
  payload: unknown
): Promise<ActionResult<{ restoredCount: number; restoredIds: string[] }>> {
  const session = await getCurrentSession();
  const result = await restoreStudentsBulk(session, payload);
  if (result.success) {
    revalidatePath("/workspace/students");
    revalidatePath("/workspace");
    revalidateStudentPublicConsumers();
  }
  return result;
}

