"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireSession } from "@/server/auth/session";
import type { ActionResult } from "@/server/contracts/result";
import {
  createAcademicTeacher,
  updateAcademicTeacher,
  type TeacherDirectoryItemDTO,
} from "../services/teacher-service";

export async function createAcademicTeacherAction(
  rawInput: unknown
): Promise<ActionResult<TeacherDirectoryItemDTO>> {
  const session = await requireSession();
  const result = await createAcademicTeacher(session, rawInput);
  if (result.success) {
    revalidateTag(`classes-${result.data.serviceUnitId}`, "max");
    revalidatePath("/workspace/academic");
    revalidatePath("/workspace");
    revalidatePath("/");
    revalidatePath("/program");
  }
  return result;
}

export async function updateAcademicTeacherAction(
  rawInput: unknown
): Promise<ActionResult<TeacherDirectoryItemDTO>> {
  const session = await requireSession();
  const result = await updateAcademicTeacher(session, rawInput);
  if (result.success) {
    revalidateTag(`classes-${result.data.serviceUnitId}`, "max");
    revalidatePath("/workspace/academic");
    revalidatePath("/workspace");
    revalidatePath("/");
    revalidatePath("/program");
  }
  return result;
}

