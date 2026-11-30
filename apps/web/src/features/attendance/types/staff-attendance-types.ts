export type StaffAttendanceStatus = "PRESENT" | "PERMITTED";

export type StaffAttendanceVerificationMethod =
  | "GPS"
  | "MANUAL"
  | "EXEMPT_PERMITTED";

export interface StaffAttendanceItemDTO {
  id: string;
  userId: string;
  userName: string;
  attendanceDate: string;
  status: StaffAttendanceStatus;
  note: string | null;
  verificationMethod: StaffAttendanceVerificationMethod;
  distanceMeters: number | null;
  checkedInAt: string;
  recordedBy: string;
  recordedByName: string;
  isManualIntervention: boolean;
}

export interface StaffDirectoryMemberDTO {
  userId: string;
  name: string;
}

export interface StaffAttendanceWorkspaceViewDTO {
  serviceUnitId: string;
  serviceUnitName: string;
  selectedDate: string;
  todayDate: string;
  checkinRadiusMeters: number;
  myTodayRecord: StaffAttendanceItemDTO | null;
  records: StaffAttendanceItemDTO[];
  unitMembers: StaffDirectoryMemberDTO[];
  summary: {
    totalMembers: number;
    presentCount: number;
    permittedCount: number;
  };
  canSelfCheckIn: boolean;
  canManageManual: boolean;
}

const EARTH_RADIUS_METERS = 6_371_000;

/**
 * Calculates great-circle distance in meters between two WGS84 coordinates (Haversine).
 */
export function calculateDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

export function evaluateGeofence(params: {
  userLat: number;
  userLng: number;
  targetLat: number;
  targetLng: number;
  radiusMeters: number;
}): { withinRadius: boolean; distanceMeters: number } {
  const distanceMeters = calculateDistanceMeters(
    params.userLat,
    params.userLng,
    params.targetLat,
    params.targetLng
  );
  return {
    withinRadius: distanceMeters <= params.radiusMeters,
    distanceMeters,
  };
}

