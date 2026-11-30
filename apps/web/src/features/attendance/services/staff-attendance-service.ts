import { MAPS_LOCATION } from "@/config/site";
import { recordAuditLog } from "@/features/audit";
import {
  getActiveUserNamesByIds,
  getUserNamesByIds,
} from "@/features/identity";
import {
  getServiceUnitGeofence,
  listActiveUserIdsForServiceUnit,
} from "@/features/organization";
import type { SessionUser } from "@/server/auth/session";
import { fail, ok, type ActionResult } from "@/server/contracts/result";
import {
  authorizeManageStaffAttendance,
  authorizeSelfCheckInStaffAttendance,
  canManageStaffAttendance,
  canSelfCheckInStaffAttendance,
} from "../permissions/attendance-policy";
import {
  findStaffAttendanceByUnitAndDate,
  findStaffAttendanceByUnitUserAndDate,
  upsertStaffAttendanceRecord,
} from "../repositories/staff-attendance-repository";
import {
  evaluateGeofence,
  type StaffAttendanceItemDTO,
  type StaffAttendanceWorkspaceViewDTO,
} from "../types/staff-attendance-types";
import {
  manualStaffAttendanceSchema,
  staffSelfCheckInSchema,
} from "../validators/staff-attendance-validator";

const DEFAULT_CHECKIN_RADIUS_METERS = 200;

export function getTodayJakartaIsoDate(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function mapStaffAttendanceRow(
  row: Awaited<ReturnType<typeof upsertStaffAttendanceRecord>>,
  nameMap: Map<string, string>
): StaffAttendanceItemDTO {
  return {
    id: row.id,
    userId: row.userId,
    userName: nameMap.get(row.userId) ?? "Anggota Tim",
    attendanceDate: row.attendanceDate,
    status: row.status,
    note: row.note ?? null,
    verificationMethod: row.verificationMethod,
    distanceMeters: row.distanceMeters ?? null,
    checkedInAt: row.checkedInAt.toISOString(),
    recordedBy: row.recordedBy,
    recordedByName: nameMap.get(row.recordedBy) ?? "Pengurus",
    isManualIntervention: row.verificationMethod === "MANUAL",
  };
}

export async function getStaffAttendanceWorkspaceView(
  user: SessionUser | null | undefined,
  params: { serviceUnitId?: string; selectedDate?: string } = {}
): Promise<ActionResult<StaffAttendanceWorkspaceViewDTO>> {
  if (!user) {
    return fail("UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }

  const serviceUnitId =
    params.serviceUnitId ?? user.memberships[0]?.serviceUnitId;
  if (!serviceUnitId) {
    return fail(
      "SCOPE_DENIED",
      "Akun Anda belum terhubung dengan unit layanan aktif."
    );
  }

  const selfAllowed = canSelfCheckInStaffAttendance(user, serviceUnitId);
  const manageAllowed = canManageStaffAttendance(user, serviceUnitId);

  if (!selfAllowed && !manageAllowed) {
    return fail(
      "PERMISSION_DENIED",
      "Anda tidak memiliki akses untuk melihat presensi tim pelayanan."
    );
  }

  const todayDate = getTodayJakartaIsoDate();
  const selectedDate =
    params.selectedDate && /^\d{4}-\d{2}-\d{2}$/.test(params.selectedDate)
      ? params.selectedDate
      : todayDate;

  const [geofence, unitUserIds, dateRows, myTodayRow] = await Promise.all([
    getServiceUnitGeofence(serviceUnitId),
    listActiveUserIdsForServiceUnit(serviceUnitId),
    findStaffAttendanceByUnitAndDate(serviceUnitId, selectedDate),
    selectedDate === todayDate
      ? Promise.resolve(null)
      : findStaffAttendanceByUnitUserAndDate(serviceUnitId, user.id, todayDate),
  ]);

  const allUserIds = Array.from(
    new Set([
      ...unitUserIds,
      ...dateRows.map((r) => r.userId),
      ...dateRows.map((r) => r.recordedBy),
      user.id,
      ...(myTodayRow ? [myTodayRow.recordedBy] : []),
    ])
  );

  const [nameMap, activeUnitNameMap] = await Promise.all([
    getUserNamesByIds(allUserIds),
    getActiveUserNamesByIds(unitUserIds),
  ]);

  const records = dateRows.map((row) => mapStaffAttendanceRow(row, nameMap));
  const resolvedMyTodayRow =
    selectedDate === todayDate
      ? (dateRows.find((r) => r.userId === user.id) ?? null)
      : myTodayRow;

  const myTodayRecord = resolvedMyTodayRow
    ? mapStaffAttendanceRow(resolvedMyTodayRow, nameMap)
    : null;

  const unitMembers = Array.from(activeUnitNameMap.entries())
    .map(([id, name]) => ({
      userId: id,
      name,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "id"));

  const presentCount = records.filter((r) => r.status === "PRESENT").length;
  const permittedCount = records.filter((r) => r.status === "PERMITTED").length;

  return ok({
    serviceUnitId,
    serviceUnitName: geofence?.name ?? "Rumah Belajar Griya Asih",
    selectedDate,
    todayDate,
    checkinRadiusMeters:
      geofence?.checkinRadiusMeters ?? DEFAULT_CHECKIN_RADIUS_METERS,
    myTodayRecord,
    records,
    unitMembers,
    summary: {
      totalMembers: unitMembers.length,
      presentCount,
      permittedCount,
    },
    canSelfCheckIn: selfAllowed,
    canManageManual: manageAllowed,
  });
}

export async function checkInStaffAttendance(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<StaffAttendanceItemDTO>> {
  const parsed = staffSelfCheckInSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ?? "Data presensi tidak valid."
    );
  }

  const { serviceUnitId, status, note, latitude, longitude } = parsed.data;

  const authz = authorizeSelfCheckInStaffAttendance(user, serviceUnitId);
  if (!authz.success) return authz;
  const actor = user as SessionUser;

  const geofence = await getServiceUnitGeofence(serviceUnitId);
  const organizationId =
    geofence?.organizationId ?? actor.memberships[0]?.organizationId;
  if (!organizationId) {
    return fail("RESOURCE_NOT_FOUND", "Unit layanan tidak ditemukan.");
  }

  const targetLat = geofence?.latitude ?? MAPS_LOCATION.coordinates.lat;
  const targetLng = geofence?.longitude ?? MAPS_LOCATION.coordinates.lng;
  const radiusMeters =
    geofence?.checkinRadiusMeters ?? DEFAULT_CHECKIN_RADIUS_METERS;

  let distanceMeters: number | null = null;
  let verificationMethod: "GPS" | "EXEMPT_PERMITTED" = "EXEMPT_PERMITTED";

  if (status === "PRESENT") {
    const check = evaluateGeofence({
      userLat: latitude as number,
      userLng: longitude as number,
      targetLat,
      targetLng,
      radiusMeters,
    });
    distanceMeters = check.distanceMeters;

    if (!check.withinRadius) {
      return fail(
        "VALIDATION_FAILED",
        `Lokasi Anda terdeteksi di luar area Rumah Belajar (sekitar ${check.distanceMeters} m, batas ${radiusMeters} m). Pastikan GPS aktif atau hubungi pengurus untuk pencatatan manual.`
      );
    }
    verificationMethod = "GPS";
  }

  const attendanceDate = getTodayJakartaIsoDate();
  const cleanNote = note && note.length > 0 ? note : null;

  const saved = await upsertStaffAttendanceRecord({
    organizationId,
    serviceUnitId,
    userId: actor.id,
    attendanceDate,
    status,
    note: cleanNote,
    verificationMethod,
    distanceMeters,
    recordedBy: actor.id,
  });

  const statusLabel = status === "PRESENT" ? "Hadir" : "Izin";
  await recordAuditLog({
    organizationId,
    serviceUnitId,
    actorId: actor.id,
    action: "StaffAttendanceCheckedIn",
    entityType: "staff_attendance",
    entityId: saved.id,
    description: `${actor.name} mencatat presensi tim pelayanan (${statusLabel}) untuk ${attendanceDate}${cleanNote ? ` — ${cleanNote}` : ""}.`,
    metadata: {
      attendanceDate,
      status,
      verificationMethod,
      distanceMeters,
      note: cleanNote,
    },
  });

  const nameMap = new Map<string, string>([[actor.id, actor.name]]);
  return ok(mapStaffAttendanceRow(saved, nameMap));
}

export async function recordManualStaffAttendance(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<StaffAttendanceItemDTO>> {
  const parsed = manualStaffAttendanceSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ?? "Data pencatatan manual tidak valid."
    );
  }

  const { serviceUnitId, targetUserId, attendanceDate, status, note } =
    parsed.data;

  const authz = authorizeManageStaffAttendance(user, serviceUnitId);
  if (!authz.success) return authz;
  const actor = user as SessionUser;

  const geofence = await getServiceUnitGeofence(serviceUnitId);
  const organizationId =
    geofence?.organizationId ?? actor.memberships[0]?.organizationId;
  if (!organizationId) {
    return fail("RESOURCE_NOT_FOUND", "Unit layanan tidak ditemukan.");
  }

  const cleanNote = note && note.length > 0 ? note : null;

  const saved = await upsertStaffAttendanceRecord({
    organizationId,
    serviceUnitId,
    userId: targetUserId,
    attendanceDate,
    status,
    note: cleanNote,
    verificationMethod: "MANUAL",
    distanceMeters: null,
    recordedBy: actor.id,
  });

  const nameMap = await getUserNamesByIds([targetUserId, actor.id]);
  const targetName = nameMap.get(targetUserId) ?? "Anggota Tim";
  const statusLabel = status === "PRESENT" ? "Hadir" : "Izin";

  await recordAuditLog({
    organizationId,
    serviceUnitId,
    actorId: actor.id,
    action: "StaffAttendanceRecordedManually",
    entityType: "staff_attendance",
    entityId: saved.id,
    description: `${actor.name} mencatat presensi manual untuk ${targetName} (${statusLabel}) pada ${attendanceDate}${cleanNote ? ` — ${cleanNote}` : ""}.`,
    metadata: {
      targetUserId,
      attendanceDate,
      status,
      verificationMethod: "MANUAL",
      note: cleanNote,
    },
  });

  return ok(mapStaffAttendanceRow(saved, nameMap));
}
