"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/server/auth/session";
import type { ActionResult } from "@/server/contracts/result";
import {
  archiveManagedSubject,
  createManagedSubject,
  updateManagedSubject,
} from "../services/subject-service";

function revalidateSubjectConsumers() {
  revalidatePath("/workspace/academic");
  revalidatePath("/");
  revalidatePath("/program");
}

export async function createAcademicSubjectAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; serviceUnitId: string }>> {
  const session = await requireSession();
  const result = await createManagedSubject(session, rawInput);
  if (result.success) revalidateSubjectConsumers();
  return result;
}

export async function updateAcademicSubjectAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; serviceUnitId: string }>> {
  const session = await requireSession();
  const result = await updateManagedSubject(session, rawInput);
  if (result.success) revalidateSubjectConsumers();
  return result;
}

export async function archiveAcademicSubjectAction(
  rawInput: unknown
): Promise<ActionResult<{ archived: true; serviceUnitId: string }>> {
  const session = await requireSession();
  const result = await archiveManagedSubject(session, rawInput);
  if (result.success) revalidateSubjectConsumers();
  return result;
}

