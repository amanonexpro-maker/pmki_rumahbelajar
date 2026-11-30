"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/server/auth/session";
import type { ActionResult } from "@/server/contracts/result";
import {
  checkInStaffAttendance,
  recordManualStaffAttendance,
} from "../services/staff-attendance-service";
import type { StaffAttendanceItemDTO } from "../types/staff-attendance-types";

export async function selfCheckInStaffAttendanceAction(
  rawInput: unknown
): Promise<ActionResult<StaffAttendanceItemDTO>> {
  const session = await requireSession();
  const result = await checkInStaffAttendance(session, rawInput);
  if (result.success) {
    revalidatePath("/workspace/attendance");
    revalidatePath("/workspace");
  }
  return result;
}

export async function recordManualStaffAttendanceAction(
  rawInput: unknown
): Promise<ActionResult<StaffAttendanceItemDTO>> {
  const session = await requireSession();
  const result = await recordManualStaffAttendance(session, rawInput);
  if (result.success) {
    revalidatePath("/workspace/attendance");
    revalidatePath("/workspace");
  }
  return result;
}

