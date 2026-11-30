import { describe, expect, it } from "vitest";
import { updateMyProfileSchema } from "@/features/identity";
import type { SessionUser } from "@/server/auth/session";
import {
  authorizeArchiveClass,
  authorizeCreateClass,
  authorizeCreateSchedule,
  authorizeCreateTeacher,
  authorizeManageAcademicYears,
  authorizeManageSubjects,
  authorizeUpdateClass,
  authorizeUpdateSchedule,
  authorizeUpdateTeacher,
  canArchiveClass,
  canCreateClass,
  canCreateSchedule,
  canCreateTeacher,
  canManageAcademicYears,
  canManageSubjects,
  canReadClasses,
  canReadSchedules,
  canReadTeachers,
  canUpdateClass,
  canUpdateSchedule,
  canUpdateTeacher,
} from "./permissions/academic-policy";
import {
  archiveClassSchema,
  archiveScheduleSchema,
  archiveSubjectSchema,
  createAcademicYearSchema,
  createClassSchema,
  createScheduleSchema,
  createSubjectSchema,
  createTeacherSchema,
  enrollStudentToClassSchema,
  manageCreateClassSchema,
  manageUpdateClassSchema,
  updateAcademicYearSchema,
  updateScheduleSchema,
  updateSubjectSchema,
  updateTeacherSchema,
} from "./validators/academic-validator";

const ORG_ID = "01950000-0000-7000-8000-000000000001";
const UNIT_ID = "01950000-0000-7000-8000-000000000010";
const OTHER_UNIT_ID = "01950000-0000-7000-8000-000000000099";
const YEAR_ID = "01950000-0000-7000-8000-000000000020";

const coordinatorUser: SessionUser = {
  id: "coord-1",
  email: "pengurus.lawang@pmki.org",
  name: "Ms. Evi",
  roles: ["UNIT_COORDINATOR"],
  permissions: [
    "class.read",
    "class.create",
    "class.update",
    "schedule.read",
    "teacher.read",
    "teacher.create",
    "teacher.update",
  ],
  memberships: [{ organizationId: ORG_ID, serviceUnitId: UNIT_ID }],
};

const teacherUser: SessionUser = {
  id: "teacher-1",
  email: "guru.matematika@pmki.org",
  name: "Pak Budi",
  roles: ["TEACHER"],
  permissions: ["class.read", "schedule.read"],
  memberships: [{ organizationId: ORG_ID, serviceUnitId: UNIT_ID }],
};

describe("Academic Domain — Validators & Policies", () => {
  it("validates createClassSchema and rejects invalid capacity or category", () => {
    const valid = createClassSchema.safeParse({
      organizationId: ORG_ID,
      serviceUnitId: UNIT_ID,
      academicYearId: YEAR_ID,
      name: "SD Kelas 3",
      category: "SD",
      capacity: 20,
      roomName: "Ruang A",
    });
    expect(valid.success).toBe(true);

    const invalid = createClassSchema.safeParse({
      organizationId: ORG_ID,
      serviceUnitId: UNIT_ID,
      academicYearId: YEAR_ID,
      name: "A",
      category: "SMA",
      capacity: 0,
    });
    expect(invalid.success).toBe(false);
  });

  it("validates enrollStudentToClassSchema UUIDs", () => {
    expect(
      enrollStudentToClassSchema.safeParse({
        studentId: ORG_ID,
        classId: UNIT_ID,
      }).success
    ).toBe(true);
    expect(
      enrollStudentToClassSchema.safeParse({
        studentId: "bukan-uuid",
        classId: "",
      }).success
    ).toBe(false);
  });

  it("enforces Academic RBAC and serviceUnitId scope", () => {
    expect(canReadClasses(teacherUser, UNIT_ID)).toBe(true);
    expect(canReadSchedules(teacherUser, UNIT_ID)).toBe(true);
    expect(canReadClasses(teacherUser, OTHER_UNIT_ID)).toBe(false);

    const teacherCreate = authorizeCreateClass(teacherUser, UNIT_ID);
    expect(teacherCreate.success).toBe(false);
    if (!teacherCreate.success) {
      expect(teacherCreate.error.code).toBe("PERMISSION_DENIED");
    }

    expect(authorizeCreateClass(coordinatorUser, UNIT_ID).success).toBe(true);
    expect(authorizeUpdateClass(coordinatorUser, UNIT_ID).success).toBe(true);

    const crossUnit = authorizeCreateClass(coordinatorUser, OTHER_UNIT_ID);
    expect(crossUnit.success).toBe(false);
    if (!crossUnit.success) {
      expect(crossUnit.error.code).toBe("SCOPE_DENIED");
    }
  });
});


describe("Teacher CRUD & Profile Extensions — Validators & Policies", () => {
  it("validates createTeacherSchema, updateTeacherSchema, and extended updateMyProfileSchema", () => {
    expect(
      createTeacherSchema.safeParse({
        serviceUnitId: UNIT_ID,
        name: "Budi Santoso S.Pd",
        phone: "0812-3456-7890",
        email: "guru@pmki.org",
        originSchool: "SD Katolik Lawang",
        isCoordinator: false,
      }).success
    ).toBe(true);

    expect(
      updateTeacherSchema.safeParse({
        teacherId: YEAR_ID,
        serviceUnitId: UNIT_ID,
        name: "Budi Santoso S.Pd",
        active: false,
        reason: "Sedang cuti tugas selama satu semester.",
      }).success
    ).toBe(true);

    expect(
      updateMyProfileSchema.safeParse({
        name: "Ms. Evi S.Pd",
        phone: "0812-0000-1111",
        affiliation: "SD Katolik Lawang",
        expertise: "Matematika & Literasi",
        publicBio: "Mendampingi anak-anak belajar dengan sukacita.",
        showOnPublic: true,
      }).success
    ).toBe(true);
  });

  it("grants teacher.create and teacher.update to UNIT_COORDINATOR in unit scope and denies TEACHER", () => {
    expect(canReadTeachers(coordinatorUser, UNIT_ID)).toBe(true);
    expect(canCreateTeacher(coordinatorUser, UNIT_ID)).toBe(true);
    expect(canUpdateTeacher(coordinatorUser, UNIT_ID)).toBe(true);
    expect(authorizeCreateTeacher(coordinatorUser, UNIT_ID).success).toBe(true);
    expect(authorizeUpdateTeacher(coordinatorUser, UNIT_ID).success).toBe(true);

    expect(authorizeCreateTeacher(coordinatorUser, OTHER_UNIT_ID).success).toBe(
      false
    );
    expect(canCreateTeacher(teacherUser, UNIT_ID)).toBe(false);
    expect(canUpdateTeacher(teacherUser, UNIT_ID)).toBe(false);
    expect(authorizeCreateTeacher(teacherUser, UNIT_ID).success).toBe(false);
  });
});

describe("Academic Year CRUD — Validators & Policies", () => {
  const adminUser: SessionUser = {
    id: "admin-1",
    email: "orgadmin@pmki.org",
    name: "Admin Organisasi",
    roles: ["ORG_ADMIN"],
    permissions: ["academic-year.read", "academic-year.manage"],
    memberships: [{ organizationId: ORG_ID, serviceUnitId: UNIT_ID }],
  };

  it("validates createAcademicYearSchema and rejects endDate <= startDate", () => {
    expect(
      createAcademicYearSchema.safeParse({
        serviceUnitId: UNIT_ID,
        name: "2027/2028",
        startDate: "2027-07-01",
        endDate: "2028-06-30",
        setActive: true,
      }).success
    ).toBe(true);

    expect(
      createAcademicYearSchema.safeParse({
        serviceUnitId: UNIT_ID,
        name: "2027/2028",
        startDate: "2028-07-01",
        endDate: "2027-06-30",
      }).success
    ).toBe(false);

    expect(
      updateAcademicYearSchema.safeParse({
        academicYearId: YEAR_ID,
        serviceUnitId: UNIT_ID,
        name: "2026/2027",
        startDate: "2026-07-01",
        endDate: "2027-06-30",
      }).success
    ).toBe(true);
  });

  it("restricts academic-year.manage to authorized admins in unit scope", () => {
    expect(canManageAcademicYears(adminUser, UNIT_ID)).toBe(true);
    expect(authorizeManageAcademicYears(adminUser, UNIT_ID).success).toBe(true);
    expect(authorizeManageAcademicYears(adminUser, OTHER_UNIT_ID).success).toBe(
      false
    );
    expect(canManageAcademicYears(coordinatorUser, UNIT_ID)).toBe(false);
    expect(authorizeManageAcademicYears(teacherUser, UNIT_ID).success).toBe(
      false
    );
  });
});

describe("Class CRUD — Validators & Policies", () => {
  const archiveAdmin: SessionUser = {
    id: "admin-archive-1",
    email: "orgadmin@pmki.org",
    name: "Admin Organisasi",
    roles: ["ORG_ADMIN"],
    permissions: ["class.read", "class.create", "class.update", "class.archive"],
    memberships: [{ organizationId: ORG_ID, serviceUnitId: UNIT_ID }],
  };

  it("validates manageCreateClassSchema and manageUpdateClassSchema", () => {
    expect(
      manageCreateClassSchema.safeParse({
        serviceUnitId: UNIT_ID,
        academicYearId: YEAR_ID,
        name: "SD Kelas 4",
        category: "SD",
        capacity: 25,
        roomName: "Ruang B",
        mainTeacherId: ORG_ID,
      }).success
    ).toBe(true);

    expect(
      manageUpdateClassSchema.safeParse({
        classId: YEAR_ID,
        serviceUnitId: UNIT_ID,
        name: "SD Kelas 4",
        category: "SD",
        capacity: 30,
        mainTeacherId: null,
      }).success
    ).toBe(true);

    expect(
      archiveClassSchema.safeParse({
        classId: YEAR_ID,
        serviceUnitId: UNIT_ID,
        reason: "",
      }).success
    ).toBe(false);

    expect(
      archiveClassSchema.safeParse({
        classId: YEAR_ID,
        serviceUnitId: UNIT_ID,
        reason: "abc",
      }).success
    ).toBe(false);

    expect(
      archiveClassSchema.safeParse({
        classId: YEAR_ID,
        serviceUnitId: UNIT_ID,
        reason: "Kelas digabung ke SD Kelas 3-4 tahun ajaran ini.",
      }).success
    ).toBe(true);
  });

  it("enforces class.create/update for coordinator and class.archive for admin", () => {
    expect(canCreateClass(coordinatorUser, UNIT_ID)).toBe(true);
    expect(canUpdateClass(coordinatorUser, UNIT_ID)).toBe(true);
    expect(canArchiveClass(coordinatorUser, UNIT_ID)).toBe(false);
    expect(authorizeArchiveClass(coordinatorUser, UNIT_ID).success).toBe(false);

    expect(canArchiveClass(archiveAdmin, UNIT_ID)).toBe(true);
    expect(authorizeArchiveClass(archiveAdmin, UNIT_ID).success).toBe(true);
    expect(authorizeArchiveClass(archiveAdmin, OTHER_UNIT_ID).success).toBe(
      false
    );
  });
});

describe("Subjects & Schedules CRUD — Validators & Policies", () => {
  const schedCoordinator: SessionUser = {
    ...coordinatorUser,
    permissions: [
      ...coordinatorUser.permissions,
      "schedule.create",
      "schedule.update",
    ],
  };

  it("validates Subject schemas and enforces mandatory archive reason", () => {
    const created = createSubjectSchema.safeParse({
      serviceUnitId: UNIT_ID,
      code: "mtk",
      name: "Matematika Ceria",
      description: "Latihan berhitung dan soal cerita.",
    });
    expect(created.success).toBe(true);
    if (created.success) {
      expect(created.data.code).toBe("MTK");
    }

    expect(
      updateSubjectSchema.safeParse({
        subjectId: YEAR_ID,
        serviceUnitId: UNIT_ID,
        code: "ENG",
        name: "Bahasa Inggris Praktis",
        active: true,
      }).success
    ).toBe(true);

    expect(
      archiveSubjectSchema.safeParse({
        subjectId: YEAR_ID,
        serviceUnitId: UNIT_ID,
        reason: "ok",
      }).success
    ).toBe(false);

    expect(
      archiveSubjectSchema.safeParse({
        subjectId: YEAR_ID,
        serviceUnitId: UNIT_ID,
        reason: "Materi digabung ke program literasi.",
      }).success
    ).toBe(true);
  });

  it("validates Schedule schemas (endTime > startTime) and RBAC scope", () => {
    expect(
      createScheduleSchema.safeParse({
        serviceUnitId: UNIT_ID,
        classId: YEAR_ID,
        subjectId: ORG_ID,
        teacherId: UNIT_ID,
        dayOfWeek: "Sabtu",
        startTime: "15:00",
        endTime: "15:45",
        location: "Ruang A",
      }).success
    ).toBe(true);

    expect(
      createScheduleSchema.safeParse({
        serviceUnitId: UNIT_ID,
        classId: YEAR_ID,
        subjectId: ORG_ID,
        teacherId: UNIT_ID,
        dayOfWeek: "Sabtu",
        startTime: "16:00",
        endTime: "15:00",
      }).success
    ).toBe(false);

    expect(
      updateScheduleSchema.safeParse({
        scheduleId: YEAR_ID,
        serviceUnitId: UNIT_ID,
        classId: YEAR_ID,
        subjectId: ORG_ID,
        teacherId: UNIT_ID,
        dayOfWeek: "Sabtu",
        startTime: "15:00",
        endTime: "16:00",
        active: true,
      }).success
    ).toBe(true);

    expect(
      archiveScheduleSchema.safeParse({
        scheduleId: YEAR_ID,
        serviceUnitId: UNIT_ID,
        reason: "Jadwal dipindahkan ke sesi sore.",
      }).success
    ).toBe(true);

    expect(canManageSubjects(schedCoordinator, UNIT_ID)).toBe(true);
    expect(authorizeManageSubjects(schedCoordinator, UNIT_ID).success).toBe(true);
    expect(canCreateSchedule(schedCoordinator, UNIT_ID)).toBe(true);
    expect(canUpdateSchedule(schedCoordinator, UNIT_ID)).toBe(true);
    expect(authorizeCreateSchedule(schedCoordinator, UNIT_ID).success).toBe(true);
    expect(authorizeUpdateSchedule(schedCoordinator, OTHER_UNIT_ID).success).toBe(
      false
    );
    expect(canCreateSchedule(teacherUser, UNIT_ID)).toBe(false);
    expect(canManageSubjects(teacherUser, UNIT_ID)).toBe(false);
  });
});
