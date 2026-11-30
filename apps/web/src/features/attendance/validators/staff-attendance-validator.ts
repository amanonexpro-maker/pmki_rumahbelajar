import { z } from "zod";

export const STAFF_ATTENDANCE_STATUS_VALUES = ["PRESENT", "PERMITTED"] as const;

const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.");

const optionalNoteSchema = z
  .string()
  .trim()
  .max(240, "Catatan maksimal 240 karakter.")
  .optional()
  .nullable();

export const staffSelfCheckInSchema = z
  .object({
    serviceUnitId: z.string().uuid("Unit layanan tidak valid."),
    status: z.enum(STAFF_ATTENDANCE_STATUS_VALUES, {
      message: "Pilih status Hadir atau Izin.",
    }),
    note: optionalNoteSchema,
    latitude: z
      .number()
      .min(-90, "Koordinat lintang tidak valid.")
      .max(90, "Koordinat lintang tidak valid.")
      .optional()
      .nullable(),
    longitude: z
      .number()
      .min(-180, "Koordinat bujur tidak valid.")
      .max(180, "Koordinat bujur tidak valid.")
      .optional()
      .nullable(),
  })
  .superRefine((val, ctx) => {
    if (
      val.status === "PRESENT" &&
      (typeof val.latitude !== "number" || typeof val.longitude !== "number")
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["latitude"],
        message:
          "Lokasi GPS diperlukan untuk mencatat kehadiran. Aktifkan izin lokasi pada perangkat Anda.",
      });
    }
  });

export type StaffSelfCheckInInput = z.infer<typeof staffSelfCheckInSchema>;

export const manualStaffAttendanceSchema = z.object({
  serviceUnitId: z.string().uuid("Unit layanan tidak valid."),
  targetUserId: z.string().uuid("Pilih anggota tim pelayanan."),
  attendanceDate: dateStringSchema,
  status: z.enum(STAFF_ATTENDANCE_STATUS_VALUES, {
    message: "Pilih status Hadir atau Izin.",
  }),
  note: optionalNoteSchema,
});

export type ManualStaffAttendanceInput = z.infer<
  typeof manualStaffAttendanceSchema
>;

