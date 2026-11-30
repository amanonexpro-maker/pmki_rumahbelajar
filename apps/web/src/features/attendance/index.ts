/**
 * Attendance Domain Public API (11 §12).
 */
export const DOMAIN_NAME = "attendance" as const;

export {
  getAttendanceSessionWorkspaceView,
  getQuickAttendanceRosterView,
  listAttendanceSessionHistory,
  recordAttendanceSession,
  recordQuickAttendanceBatch,
} from "./services/attendance-service";

export {
  checkInStaffAttendance,
  getStaffAttendanceWorkspaceView,
  getTodayJakartaIsoDate,
  recordManualStaffAttendance,
} from "./services/staff-attendance-service";

export {
  recordAttendanceSessionAction,
  recordQuickAttendanceAction,
} from "./actions/attendance-actions";

export {
  recordManualStaffAttendanceAction,
  selfCheckInStaffAttendanceAction,
} from "./actions/staff-attendance-actions";

export {
  authorizeManageStaffAttendance,
  authorizeReadAttendance,
  authorizeRecordAttendance,
  authorizeSelfCheckInStaffAttendance,
  canManageStaffAttendance,
  canReadAttendance,
  canRecordAttendance,
  canSelfCheckInStaffAttendance,
} from "./permissions/attendance-policy";

export {
  ATTENDANCE_STATUS_VALUES,
  attendanceEntrySchema,
  quickAttendanceEntrySchema,
  recordAttendanceSessionSchema,
  recordQuickAttendanceSchema,
  type RecordAttendanceSessionInput,
  type RecordQuickAttendanceInput,
} from "./validators/attendance-validator";

export {
  STAFF_ATTENDANCE_STATUS_VALUES,
  manualStaffAttendanceSchema,
  staffSelfCheckInSchema,
  type ManualStaffAttendanceInput,
  type StaffSelfCheckInInput,
} from "./validators/staff-attendance-validator";

export type {
  AttendanceRecordItemDTO,
  AttendanceSessionDetailDTO,
  AttendanceSessionHistoryItemDTO,
  QuickAttendanceRosterItemDTO,
  QuickAttendanceWorkspaceViewDTO,
  RecordAttendanceSessionResultDTO,
  RecordQuickAttendanceResultDTO,
} from "./types/attendance-types";

export {
  calculateDistanceMeters,
  evaluateGeofence,
  type StaffAttendanceItemDTO,
  type StaffAttendanceStatus,
  type StaffAttendanceVerificationMethod,
  type StaffAttendanceWorkspaceViewDTO,
  type StaffDirectoryMemberDTO,
} from "./types/staff-attendance-types";

export { AttendanceWorkspaceClient } from "./components/attendance-workspace-client";
export { StaffSelfCheckInCard } from "./components/staff-self-checkin-card";

