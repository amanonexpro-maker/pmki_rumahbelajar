import { describe, expect, it } from "vitest";
import type { SessionUser } from "@/server/auth/session";
import {
  authorizeManageStaffAttendance,
  authorizeSelfCheckInStaffAttendance,
  canManageStaffAttendance,
  canSelfCheckInStaffAttendance,
} from "./permissions/attendance-policy";
import {
  calculateDistanceMeters,
  evaluateGeofence,
} from "./types/staff-attendance-types";
import {
  manualStaffAttendanceSchema,
  staffSelfCheckInSchema,
} from "./validators/staff-attendance-validator";

const ORG_ID = "01950000-0000-7000-8000-000000000001";
const UNIT_ID = "01950000-0000-7000-8000-000000000010";
const OTHER_UNIT_ID = "01950000-0000-7000-8000-000000000099";
const TARGET_USER_ID = "01950000-0000-7000-8000-000000000200";

const RBGA_LAT = -7.839429;
const RBGA_LNG = 112.7008636;

const volunteerSession: SessionUser = {
  id: "volunteer-1",
  email: "relawan@pmki.org",
  name: "Kak Dina",
  roles: ["VOLUNTEER"],
  permissions: ["attendance.read"],
  memberships: [{ organizationId: ORG_ID, serviceUnitId: UNIT_ID }],
};

const coordinatorSession: SessionUser = {
  id: "coord-1",
  email: "koordinator@pmki.org",
  name: "Bu Evi",
  roles: ["UNIT_COORDINATOR"],
  permissions: ["attendance.read", "attendance.record", "attendance.update"],
  memberships: [{ organizationId: ORG_ID, serviceUnitId: UNIT_ID }],
};

describe("Staff Attendance — Geofence, Validation & Policies", () => {
  it("computes Haversine distance accurately and enforces 200m geofence", () => {
    expect(
      calculateDistanceMeters(RBGA_LAT, RBGA_LNG, RBGA_LAT, RBGA_LNG)
    ).toBe(0);

    // ~111m north of RBGA (0.001 degree latitude)
    const inside = evaluateGeofence({
      userLat: RBGA_LAT + 0.001,
      userLng: RBGA_LNG,
      targetLat: RBGA_LAT,
      targetLng: RBGA_LNG,
      radiusMeters: 200,
    });
    expect(inside.withinRadius).toBe(true);
    expect(inside.distanceMeters).toBeGreaterThan(90);
    expect(inside.distanceMeters).toBeLessThan(130);

    // ~555m north of RBGA (0.005 degree latitude)
    const outside = evaluateGeofence({
      userLat: RBGA_LAT + 0.005,
      userLng: RBGA_LNG,
      targetLat: RBGA_LAT,
      targetLng: RBGA_LNG,
      radiusMeters: 200,
    });
    expect(outside.withinRadius).toBe(false);
    expect(outside.distanceMeters).toBeGreaterThan(500);
  });

  it("requires GPS coordinates for PRESENT self check-in, but exempts PERMITTED", () => {
    const presentMissingGps = staffSelfCheckInSchema.safeParse({
      serviceUnitId: UNIT_ID,
      status: "PRESENT",
      note: "Belajar reguler",
    });
    expect(presentMissingGps.success).toBe(false);

    const presentWithGps = staffSelfCheckInSchema.safeParse({
      serviceUnitId: UNIT_ID,
      status: "PRESENT",
      note: "Belajar reguler",
      latitude: RBGA_LAT,
      longitude: RBGA_LNG,
    });
    expect(presentWithGps.success).toBe(true);

    const permittedWithoutGps = staffSelfCheckInSchema.safeParse({
      serviceUnitId: UNIT_ID,
      status: "PERMITTED",
      note: "Ada keperluan keluarga",
    });
    expect(permittedWithoutGps.success).toBe(true);
  });

  it("validates manual staff attendance intervention payload", () => {
    const valid = manualStaffAttendanceSchema.safeParse({
      serviceUnitId: UNIT_ID,
      targetUserId: TARGET_USER_ID,
      attendanceDate: "2026-11-28",
      status: "PRESENT",
      note: "Lupa check-in, hadir mengajar",
    });
    expect(valid.success).toBe(true);

    const invalidDate = manualStaffAttendanceSchema.safeParse({
      serviceUnitId: UNIT_ID,
      targetUserId: TARGET_USER_ID,
      attendanceDate: "28-11-2026",
      status: "PRESENT",
    });
    expect(invalidDate.success).toBe(false);
  });

  it("enforces self check-in membership scope and manual intervention permission", () => {
    expect(canSelfCheckInStaffAttendance(volunteerSession, UNIT_ID)).toBe(true);
    expect(
      authorizeSelfCheckInStaffAttendance(volunteerSession, UNIT_ID).success
    ).toBe(true);

    expect(canSelfCheckInStaffAttendance(volunteerSession, OTHER_UNIT_ID)).toBe(
      false
    );
    expect(
      authorizeSelfCheckInStaffAttendance(volunteerSession, OTHER_UNIT_ID)
        .success
    ).toBe(false);

    expect(canManageStaffAttendance(volunteerSession, UNIT_ID)).toBe(false);
    expect(
      authorizeManageStaffAttendance(volunteerSession, UNIT_ID).success
    ).toBe(false);

    expect(canManageStaffAttendance(coordinatorSession, UNIT_ID)).toBe(true);
    expect(
      authorizeManageStaffAttendance(coordinatorSession, UNIT_ID).success
    ).toBe(true);
  });
});

