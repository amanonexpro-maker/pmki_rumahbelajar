"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireSession } from "@/server/auth/session";
import type { ActionResult } from "@/server/contracts/result";
import {
  activateAcademicYear,
  archiveAcademicYear,
  createAcademicYear,
  updateAcademicYear,
} from "../services/academic-year-service";
import type { AcademicYearDTO } from "../types/academic-types";

function revalidateAcademicYearConsumers(serviceUnitId?: string) {
  if (serviceUnitId) {
    revalidateTag(`academic-year-${serviceUnitId}`, "max");
    revalidateTag(`classes-${serviceUnitId}`, "max");
  }
  revalidatePath("/workspace/academic");
  revalidatePath("/workspace");
  revalidatePath("/workspace/students");
  revalidatePath("/workspace/reports");
  revalidatePath("/");
  revalidatePath("/program");
  revalidatePath("/kabar");
}

export async function createAcademicYearAction(
  rawInput: unknown
): Promise<ActionResult<AcademicYearDTO>> {
  const session = await requireSession();
  const result = await createAcademicYear(session, rawInput);
  if (result.success) revalidateAcademicYearConsumers(result.data.serviceUnitId);
  return result;
}

export async function updateAcademicYearAction(
  rawInput: unknown
): Promise<ActionResult<AcademicYearDTO>> {
  const session = await requireSession();
  const result = await updateAcademicYear(session, rawInput);
  if (result.success) revalidateAcademicYearConsumers(result.data.serviceUnitId);
  return result;
}

export async function activateAcademicYearAction(
  rawInput: unknown
): Promise<ActionResult<AcademicYearDTO>> {
  const session = await requireSession();
  const result = await activateAcademicYear(session, rawInput);
  if (result.success) revalidateAcademicYearConsumers(result.data.serviceUnitId);
  return result;
}

export async function archiveAcademicYearAction(
  rawInput: unknown
): Promise<ActionResult<{ archived: true }>> {
  const session = await requireSession();
  const result = await archiveAcademicYear(session, rawInput);
  const unitId =
    typeof rawInput === "object" &&
    rawInput !== null &&
    "serviceUnitId" in rawInput &&
    typeof (rawInput as { serviceUnitId: unknown }).serviceUnitId === "string"
      ? (rawInput as { serviceUnitId: string }).serviceUnitId
      : undefined;
  if (result.success) revalidateAcademicYearConsumers(unitId);
  return result;
}

