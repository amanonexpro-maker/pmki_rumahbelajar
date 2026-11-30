import {
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import {
  auditColumns,
  newId,
  staffAttendanceStatusEnum,
  staffAttendanceVerificationEnum,
} from "../_shared";
import { users } from "../identity/users";
import { organizations } from "../organization/organizations";
import { serviceUnits } from "../organization/service-units";

/**
 * Staff Attendance Records — Presensi Tim Pelayanan (Pengajar, Relawan, Pengurus).
 * Online-only check-in per service unit & date with server-side GPS geofence validation
 * or manual intervention by coordinator/admin.
 */
export const staffAttendanceRecords = pgTable(
  "staff_attendance_records",
  {
    id: uuid("id").primaryKey().$defaultFn(newId),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict" }),
    serviceUnitId: uuid("service_unit_id")
      .notNull()
      .references(() => serviceUnits.id, { onDelete: "restrict" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    attendanceDate: date("attendance_date").notNull(),
    status: staffAttendanceStatusEnum("status").notNull(),
    note: text("note"),
    verificationMethod: staffAttendanceVerificationEnum("verification_method")
      .notNull()
      .default("GPS"),
    distanceMeters: integer("distance_meters"),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    recordedBy: uuid("recorded_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    ...auditColumns,
  },
  (t) => [
    uniqueIndex("staff_attendance_unit_user_date_uidx").on(
      t.serviceUnitId,
      t.userId,
      t.attendanceDate
    ),
    index("staff_attendance_unit_date_idx").on(
      t.serviceUnitId,
      t.attendanceDate
    ),
    index("staff_attendance_user_idx").on(t.userId),
  ]
);

export type StaffAttendanceRecordRow =
  typeof staffAttendanceRecords.$inferSelect;

