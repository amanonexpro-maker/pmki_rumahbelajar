"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/server/auth/session";
import type { ActionResult } from "@/server/contracts/result";
import {
  archiveManagedSchedule,
  createManagedSchedule,
  updateManagedSchedule,
} from "../services/schedule-service";

function revalidateScheduleConsumers() {
  revalidatePath("/workspace/academic");
  revalidatePath("/workspace");
  revalidatePath("/");
  revalidatePath("/program");
  revalidatePath("/kabar");
  revalidatePath("/kontak");
}

export async function createAcademicScheduleAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; serviceUnitId: string }>> {
  const session = await requireSession();
  const result = await createManagedSchedule(session, rawInput);
  if (result.success) revalidateScheduleConsumers();
  return result;
}

export async function updateAcademicScheduleAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; serviceUnitId: string }>> {
  const session = await requireSession();
  const result = await updateManagedSchedule(session, rawInput);
  if (result.success) revalidateScheduleConsumers();
  return result;
}

export async function archiveAcademicScheduleAction(
  rawInput: unknown
): Promise<ActionResult<{ archived: true; serviceUnitId: string }>> {
  const session = await requireSession();
  const result = await archiveManagedSchedule(session, rawInput);
  if (result.success) revalidateScheduleConsumers();
  return result;
}

