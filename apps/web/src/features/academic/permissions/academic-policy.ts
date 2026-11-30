import type { SessionUser } from "@/server/auth/session";
import { authorize, can } from "@/server/permissions";

/**
 * Academic Domain Authorization Policies (05 §8, 11 §27).
 */
export function canReadClasses(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
): boolean {
  return can(user, "class.read", { serviceUnitId });
}

export function authorizeCreateClass(
  user: SessionUser | null | undefined,
  serviceUnitId: string
) {
  return authorize(user, "class.create", { serviceUnitId });
}

export function authorizeUpdateClass(
  user: SessionUser | null | undefined,
  serviceUnitId: string
) {
  return authorize(user, "class.update", { serviceUnitId });
}

export function canReadSchedules(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
): boolean {
  return can(user, "schedule.read", { serviceUnitId });
}

export function canReadTeachers(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
): boolean {
  return can(user, "teacher.read", { serviceUnitId });
}

export function canCreateTeacher(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
): boolean {
  return can(user, "teacher.create", { serviceUnitId });
}

export function canUpdateTeacher(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
): boolean {
  return can(user, "teacher.update", { serviceUnitId });
}

export function authorizeCreateTeacher(
  user: SessionUser | null | undefined,
  serviceUnitId: string
) {
  return authorize(user, "teacher.create", { serviceUnitId });
}

export function authorizeUpdateTeacher(
  user: SessionUser | null | undefined,
  serviceUnitId: string
) {
  return authorize(user, "teacher.update", { serviceUnitId });
}


export function canManageAcademicYears(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
): boolean {
  return can(user, "academic-year.manage", { serviceUnitId });
}

export function authorizeManageAcademicYears(
  user: SessionUser | null | undefined,
  serviceUnitId: string
) {
  return authorize(user, "academic-year.manage", { serviceUnitId });
}

export function canCreateClass(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
): boolean {
  return can(user, "class.create", { serviceUnitId });
}

export function canUpdateClass(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
): boolean {
  return can(user, "class.update", { serviceUnitId });
}

export function canArchiveClass(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
): boolean {
  return can(user, "class.archive", { serviceUnitId });
}

export function authorizeArchiveClass(
  user: SessionUser | null | undefined,
  serviceUnitId: string
) {
  return authorize(user, "class.archive", { serviceUnitId });
}
