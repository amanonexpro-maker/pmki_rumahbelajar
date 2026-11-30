/**
 * Academic Domain Public API (11 §11).
 * Cross-domain consumers MUST ONLY import from this barrel file.
 */
export const DOMAIN_NAME = "academic" as const;

export {
  createAcademicClass,
  enrollStudentInClass,
  getActiveAcademicYear,
  getClassLearningContext,
  getClassSummaryById,
  listAcademicYears,
  listClassesForServiceUnit,
  listTeachersForServiceUnit,
  resolveTeacherForActor,
} from "./services/academic-service";

export {
  createAcademicTeacher,
  listPublicActiveTeachersForUnit,
  listTeachersForManagement,
  syncTeacherByUserId,
  updateAcademicTeacher,
  type PublicActiveTeacherDTO,
  type TeacherDirectoryItemDTO,
} from "./services/teacher-service";

export {
  createAcademicTeacherAction,
  updateAcademicTeacherAction,
} from "./actions/teacher-actions";

export {
  activateAcademicYear,
  archiveAcademicYear,
  createAcademicYear,
  updateAcademicYear,
} from "./services/academic-year-service";

export {
  activateAcademicYearAction,
  archiveAcademicYearAction,
  createAcademicYearAction,
  updateAcademicYearAction,
} from "./actions/academic-year-actions";

export {
  archiveManagedAcademicClass,
  createManagedAcademicClass,
  updateManagedAcademicClass,
} from "./services/class-service";

export {
  archiveAcademicClassAction,
  createAcademicClassAction,
  updateAcademicClassAction,
} from "./actions/class-actions";

export {
  archiveManagedSubject,
  createManagedSubject,
  listPublicActiveSubjectsForUnit,
  listSubjectsForManagement,
  updateManagedSubject,
} from "./services/subject-service";

export {
  archiveAcademicSubjectAction,
  createAcademicSubjectAction,
  updateAcademicSubjectAction,
} from "./actions/subject-actions";

export {
  archiveManagedSchedule,
  createManagedSchedule,
  listPublicActiveSchedulesForUnit,
  listSchedulesForManagement,
  updateManagedSchedule,
} from "./services/schedule-service";

export {
  archiveAcademicScheduleAction,
  createAcademicScheduleAction,
  updateAcademicScheduleAction,
} from "./actions/schedule-actions";

export {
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

export {
  academicYearIdActionSchema,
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
  VALID_DAYS_OF_WEEK,
  type CreateAcademicYearInput,
  type CreateClassInput,
  type CreateScheduleInput,
  type CreateSubjectInput,
  type CreateTeacherInput,
  type EnrollStudentToClassInput,
  type ManageCreateClassInput,
  type ManageUpdateClassInput,
  type UpdateAcademicYearInput,
  type UpdateScheduleInput,
  type UpdateSubjectInput,
  type UpdateTeacherInput,
} from "./validators/academic-validator";

export { AcademicWorkspaceClient } from "./components/academic-workspace-client";
export { AcademicYearManagerTrigger } from "./components/academic-year-manager-dialog";
export { ClassManagementSection } from "./components/class-management-section";
export { ScheduleManagementSection } from "./components/schedule-management-section";
export { SubjectManagementSection } from "./components/subject-management-section";
export { TeacherManagementSection } from "./components/teacher-management-section";

export type {
  AcademicYearDTO,
  ClassLearningContextDTO,
  ClassSummaryDTO,
  EnrollStudentResultDTO,
  ManagedScheduleDTO,
  ScheduleDetailDTO,
  SubjectDTO,
} from "./types/academic-types";
