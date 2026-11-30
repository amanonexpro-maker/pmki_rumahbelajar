import type { SessionUser } from "@/server/auth/session";
import { fail, ok, type ActionResult } from "@/server/contracts/result";
import { authorize, can } from "@/server/permissions";

/**
 * Attendance Domain Authorization Policies (05 §8, 11 §12, §27).
 */
export function canReadAttendance(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
): boolean {
  return can(user, "attendance.read", { serviceUnitId });
}

export function authorizeReadAttendance(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
) {
  return authorize(user, "attendance.read", { serviceUnitId });
}

export function canRecordAttendance(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
): boolean {
  return (
    can(user, "attendance.record", { serviceUnitId }) ||
    can(user, "attendance.update", { serviceUnitId })
  );
}

export function authorizeRecordAttendance(
  user: SessionUser | null | undefined,
  serviceUnitId: string
) {
  const rec = authorize(user, "attendance.record", { serviceUnitId });
  if (rec.success) return rec;
  return authorize(user, "attendance.update", { serviceUnitId });
}

/**
 * Any authenticated member assigned to the service unit (Pengajar, Relawan, Pengurus, Admin)
 * may record their own daily attendance.
 */
export function canSelfCheckInStaffAttendance(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
): boolean {
  if (!user || !serviceUnitId) return false;
  if (can(user, "attendance.update", { serviceUnitId })) return true;
  return user.memberships.some((m) => m.serviceUnitId === serviceUnitId);
}

export function authorizeSelfCheckInStaffAttendance(
  user: SessionUser | null | undefined,
  serviceUnitId: string
): ActionResult<true> {
  if (!user) {
    return fail("UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }
  if (!canSelfCheckInStaffAttendance(user, serviceUnitId)) {
    return fail(
      "SCOPE_DENIED",
      "Anda tidak terdaftar pada unit layanan ini untuk mencatat kehadiran."
    );
  }
  return ok(true);
}

/**
 * Only users with `attendance.update` in scope (Pengurus / Koordinator / Admin)
 * may perform manual intervention for another team member.
 */
export function canManageStaffAttendance(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
): boolean {
  return can(user, "attendance.update", { serviceUnitId });
}

export function authorizeManageStaffAttendance(
  user: SessionUser | null | undefined,
  serviceUnitId: string
) {
  return authorize(user, "attendance.update", { serviceUnitId });
}

