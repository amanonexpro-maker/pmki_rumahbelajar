"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireSession } from "@/server/auth/session";
import type { ActionResult } from "@/server/contracts/result";
import {
  archiveManagedAcademicClass,
  createManagedAcademicClass,
  updateManagedAcademicClass,
} from "../services/class-service";

function revalidateClassConsumers(serviceUnitId: string) {
  revalidateTag(`classes-${serviceUnitId}`, "max");
  revalidatePath("/workspace/academic");
  revalidatePath("/workspace");
  revalidatePath("/workspace/students");
  revalidatePath("/workspace/attendance");
  revalidatePath("/workspace/development");
  revalidatePath("/");
  revalidatePath("/program");
}

export async function createAcademicClassAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; serviceUnitId: string }>> {
  const session = await requireSession();
  const result = await createManagedAcademicClass(session, rawInput);
  if (result.success) revalidateClassConsumers(result.data.serviceUnitId);
  return result;
}

export async function updateAcademicClassAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; serviceUnitId: string }>> {
  const session = await requireSession();
  const result = await updateManagedAcademicClass(session, rawInput);
  if (result.success) revalidateClassConsumers(result.data.serviceUnitId);
  return result;
}

export async function archiveAcademicClassAction(
  rawInput: unknown
): Promise<ActionResult<{ archived: true; serviceUnitId: string }>> {
  const session = await requireSession();
  const result = await archiveManagedAcademicClass(session, rawInput);
  if (result.success) revalidateClassConsumers(result.data.serviceUnitId);
  return result;
}

