import { z } from "zod";

/**
 * Academic Domain Validators (11 §11, 10 §12–14).
 */
export const createClassSchema = z.object({
  organizationId: z.string().uuid("ID organisasi tidak valid."),
  serviceUnitId: z.string().uuid("ID unit layanan tidak valid."),
  academicYearId: z.string().uuid("Pilih tahun ajaran terlebih dahulu."),
  programId: z.string().uuid().optional().nullable(),
  name: z
    .string()
    .trim()
    .min(2, "Masukkan nama kelas (minimal 2 karakter)."),
  category: z.enum(["TK", "SD", "SMP", "LITERASI"], {
    message: "Pilih kategori jenjang kelas.",
  }),
  capacity: z
    .number()
    .int()
    .min(1, "Kapasitas kelas minimal 1 peserta didik.")
    .max(100, "Kapasitas kelas maksimal 100 peserta didik."),
  roomName: z.string().trim().optional().nullable(),
});

export type CreateClassInput = z.infer<typeof createClassSchema>;

export const enrollStudentToClassSchema = z.object({
  studentId: z.string().uuid("ID peserta didik tidak valid."),
  classId: z.string().uuid("Pilih kelas tujuan penempatan terlebih dahulu."),
});

export type EnrollStudentToClassInput = z.infer<
  typeof enrollStudentToClassSchema
>;


export const createTeacherSchema = z.object({
  serviceUnitId: z.string().uuid("Unit layanan tidak valid."),
  name: z
    .string()
    .trim()
    .min(2, "Nama pengajar minimal 2 karakter.")
    .max(100, "Nama pengajar maksimal 100 karakter."),
  phone: z
    .string()
    .trim()
    .max(30, "Nomor telepon maksimal 30 karakter.")
    .optional()
    .nullable(),
  email: z
    .string()
    .trim()
    .email("Format email tidak valid.")
    .max(120, "Email maksimal 120 karakter.")
    .optional()
    .nullable()
    .or(z.literal("")),
  originSchool: z
    .string()
    .trim()
    .max(120, "Asal sekolah atau instansi maksimal 120 karakter.")
    .optional()
    .nullable(),
  isCoordinator: z.boolean().default(false),
  userId: z.string().uuid().optional().nullable(),
});

export type CreateTeacherInput = z.infer<typeof createTeacherSchema>;

export const updateTeacherSchema = z.object({
  teacherId: z.string().uuid("ID pengajar tidak valid."),
  serviceUnitId: z.string().uuid("Unit layanan tidak valid."),
  name: z
    .string()
    .trim()
    .min(2, "Nama pengajar minimal 2 karakter.")
    .max(100, "Nama pengajar maksimal 100 karakter."),
  phone: z
    .string()
    .trim()
    .max(30, "Nomor telepon maksimal 30 karakter.")
    .optional()
    .nullable(),
  email: z
    .string()
    .trim()
    .email("Format email tidak valid.")
    .max(120, "Email maksimal 120 karakter.")
    .optional()
    .nullable()
    .or(z.literal("")),
  originSchool: z
    .string()
    .trim()
    .max(120, "Asal sekolah atau instansi maksimal 120 karakter.")
    .optional()
    .nullable(),
  isCoordinator: z.boolean().default(false),
  active: z.boolean().default(true),
  userId: z.string().uuid().optional().nullable(),
  reason: z
    .string()
    .trim()
    .max(240, "Alasan maksimal 240 karakter.")
    .optional()
    .nullable(),
});

export type UpdateTeacherInput = z.infer<typeof updateTeacherSchema>;

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.");

export const createAcademicYearSchema = z
  .object({
    serviceUnitId: z.string().uuid("Unit layanan tidak valid."),
    name: z
      .string()
      .trim()
      .min(4, "Nama tahun ajaran minimal 4 karakter (mis. 2027/2028).")
      .max(40, "Nama tahun ajaran maksimal 40 karakter."),
    startDate: isoDateSchema,
    endDate: isoDateSchema,
    setActive: z.boolean().default(false),
  })
  .refine((val) => val.endDate > val.startDate, {
    path: ["endDate"],
    message: "Tanggal selesai harus setelah tanggal mulai.",
  });

export type CreateAcademicYearInput = z.infer<typeof createAcademicYearSchema>;

export const updateAcademicYearSchema = z
  .object({
    academicYearId: z.string().uuid("ID tahun ajaran tidak valid."),
    serviceUnitId: z.string().uuid("Unit layanan tidak valid."),
    name: z
      .string()
      .trim()
      .min(4, "Nama tahun ajaran minimal 4 karakter.")
      .max(40, "Nama tahun ajaran maksimal 40 karakter."),
    startDate: isoDateSchema,
    endDate: isoDateSchema,
  })
  .refine((val) => val.endDate > val.startDate, {
    path: ["endDate"],
    message: "Tanggal selesai harus setelah tanggal mulai.",
  });

export type UpdateAcademicYearInput = z.infer<typeof updateAcademicYearSchema>;

export const academicYearIdActionSchema = z.object({
  academicYearId: z.string().uuid("ID tahun ajaran tidak valid."),
  serviceUnitId: z.string().uuid("Unit layanan tidak valid."),
});

export const manageCreateClassSchema = z.object({
  serviceUnitId: z.string().uuid("Unit layanan tidak valid."),
  academicYearId: z.string().uuid("Tahun ajaran tidak valid."),
  name: z
    .string()
    .trim()
    .min(2, "Nama kelas minimal 2 karakter.")
    .max(80, "Nama kelas maksimal 80 karakter."),
  category: z.enum(["TK", "SD", "SMP"], {
    message: "Pilih jenjang TK, SD, atau SMP.",
  }),
  capacity: z.coerce
    .number()
    .int("Kapasitas harus bilangan bulat.")
    .min(1, "Kapasitas minimal 1 peserta didik.")
    .max(100, "Kapasitas maksimal 100 peserta didik."),
  roomName: z
    .string()
    .trim()
    .max(80, "Nama ruang maksimal 80 karakter.")
    .optional()
    .nullable(),
  mainTeacherId: z.string().uuid().optional().nullable(),
});

export type ManageCreateClassInput = z.infer<typeof manageCreateClassSchema>;

export const manageUpdateClassSchema = z.object({
  classId: z.string().uuid("ID kelas tidak valid."),
  serviceUnitId: z.string().uuid("Unit layanan tidak valid."),
  name: z
    .string()
    .trim()
    .min(2, "Nama kelas minimal 2 karakter.")
    .max(80, "Nama kelas maksimal 80 karakter."),
  category: z.enum(["TK", "SD", "SMP"], {
    message: "Pilih jenjang TK, SD, atau SMP.",
  }),
  capacity: z.coerce
    .number()
    .int("Kapasitas harus bilangan bulat.")
    .min(1, "Kapasitas minimal 1 peserta didik.")
    .max(100, "Kapasitas maksimal 100 peserta didik."),
  roomName: z
    .string()
    .trim()
    .max(80, "Nama ruang maksimal 80 karakter.")
    .optional()
    .nullable(),
  mainTeacherId: z.string().uuid().optional().nullable(),
});

export type ManageUpdateClassInput = z.infer<typeof manageUpdateClassSchema>;

export const archiveClassSchema = z.object({
  classId: z.string().uuid("ID kelas tidak valid."),
  serviceUnitId: z.string().uuid("Unit layanan tidak valid."),
  reason: z
    .string()
    .trim()
    .min(5, "Alasan pengarsipan wajib diisi minimal 5 karakter.")
    .max(240, "Alasan maksimal 240 karakter."),
});

export const createSubjectSchema = z.object({
  serviceUnitId: z.string().uuid("Unit layanan tidak valid."),
  code: z
    .string()
    .trim()
    .min(2, "Kode mata pelajaran minimal 2 karakter.")
    .max(16, "Kode mata pelajaran maksimal 16 karakter.")
    .transform((v) => v.toUpperCase()),
  name: z
    .string()
    .trim()
    .min(3, "Nama mata pelajaran minimal 3 karakter.")
    .max(100, "Nama mata pelajaran maksimal 100 karakter."),
  description: z
    .string()
    .trim()
    .max(400, "Deskripsi maksimal 400 karakter.")
    .optional()
    .nullable(),
  active: z.boolean().default(true),
});

export type CreateSubjectInput = z.infer<typeof createSubjectSchema>;

export const updateSubjectSchema = z.object({
  subjectId: z.string().uuid("ID mata pelajaran tidak valid."),
  serviceUnitId: z.string().uuid("Unit layanan tidak valid."),
  code: z
    .string()
    .trim()
    .min(2, "Kode mata pelajaran minimal 2 karakter.")
    .max(16, "Kode mata pelajaran maksimal 16 karakter.")
    .transform((v) => v.toUpperCase()),
  name: z
    .string()
    .trim()
    .min(3, "Nama mata pelajaran minimal 3 karakter.")
    .max(100, "Nama mata pelajaran maksimal 100 karakter."),
  description: z
    .string()
    .trim()
    .max(400, "Deskripsi maksimal 400 karakter.")
    .optional()
    .nullable(),
  active: z.boolean().optional(),
  reason: z
    .string()
    .trim()
    .max(240, "Alasan maksimal 240 karakter.")
    .optional()
    .nullable(),
});

export type UpdateSubjectInput = z.infer<typeof updateSubjectSchema>;

export const archiveSubjectSchema = z.object({
  subjectId: z.string().uuid("ID mata pelajaran tidak valid."),
  serviceUnitId: z.string().uuid("Unit layanan tidak valid."),
  reason: z
    .string()
    .trim()
    .min(5, "Alasan pengarsipan wajib diisi minimal 5 karakter.")
    .max(240, "Alasan maksimal 240 karakter."),
});

export const VALID_DAYS_OF_WEEK = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
] as const;

const hhmmSchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam harus HH:MM (mis. 15:00).");

export const createScheduleSchema = z
  .object({
    serviceUnitId: z.string().uuid("Unit layanan tidak valid."),
    classId: z.string().uuid("Pilih kelas terlebih dahulu."),
    subjectId: z.string().uuid("Pilih mata pelajaran terlebih dahulu."),
    teacherId: z.string().uuid("Pilih pengajar terlebih dahulu."),
    dayOfWeek: z.enum(VALID_DAYS_OF_WEEK, {
      message: "Pilih hari pelaksanaan belajar.",
    }),
    startTime: hhmmSchema,
    endTime: hhmmSchema,
    location: z
      .string()
      .trim()
      .max(120, "Lokasi maksimal 120 karakter.")
      .optional()
      .nullable(),
  })
  .refine((val) => val.endTime > val.startTime, {
    path: ["endTime"],
    message: "Jam selesai harus lebih lambat dari jam mulai.",
  });

export type CreateScheduleInput = z.infer<typeof createScheduleSchema>;

export const updateScheduleSchema = z
  .object({
    scheduleId: z.string().uuid("ID jadwal tidak valid."),
    serviceUnitId: z.string().uuid("Unit layanan tidak valid."),
    classId: z.string().uuid("Pilih kelas terlebih dahulu."),
    subjectId: z.string().uuid("Pilih mata pelajaran terlebih dahulu."),
    teacherId: z.string().uuid("Pilih pengajar terlebih dahulu."),
    dayOfWeek: z.enum(VALID_DAYS_OF_WEEK, {
      message: "Pilih hari pelaksanaan belajar.",
    }),
    startTime: hhmmSchema,
    endTime: hhmmSchema,
    location: z
      .string()
      .trim()
      .max(120, "Lokasi maksimal 120 karakter.")
      .optional()
      .nullable(),
    active: z.boolean().optional(),
    reason: z
      .string()
      .trim()
      .max(240, "Alasan maksimal 240 karakter.")
      .optional()
      .nullable(),
  })
  .refine((val) => val.endTime > val.startTime, {
    path: ["endTime"],
    message: "Jam selesai harus lebih lambat dari jam mulai.",
  });

export type UpdateScheduleInput = z.infer<typeof updateScheduleSchema>;

export const archiveScheduleSchema = z.object({
  scheduleId: z.string().uuid("ID jadwal tidak valid."),
  serviceUnitId: z.string().uuid("Unit layanan tidak valid."),
  reason: z
    .string()
    .trim()
    .min(5, "Alasan pengarsipan wajib diisi minimal 5 karakter.")
    .max(240, "Alasan maksimal 240 karakter."),
});
