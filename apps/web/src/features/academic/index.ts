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
  authorizeArchiveClass,
  authorizeCreateClass,
  authorizeCreateTeacher,
  authorizeManageAcademicYears,
  authorizeUpdateClass,
  authorizeUpdateTeacher,
  canArchiveClass,
  canCreateClass,
  canCreateTeacher,
  canManageAcademicYears,
  canReadClasses,
  canReadSchedules,
  canReadTeachers,
  canUpdateClass,
  canUpdateTeacher,
} from "./permissions/academic-policy";

export {
  academicYearIdActionSchema,
  archiveClassSchema,
  createAcademicYearSchema,
  createClassSchema,
  createTeacherSchema,
  enrollStudentToClassSchema,
  manageCreateClassSchema,
  manageUpdateClassSchema,
  updateAcademicYearSchema,
  updateTeacherSchema,
  type CreateAcademicYearInput,
  type CreateClassInput,
  type CreateTeacherInput,
  type EnrollStudentToClassInput,
  type ManageCreateClassInput,
  type ManageUpdateClassInput,
  type UpdateAcademicYearInput,
  type UpdateTeacherInput,
} from "./validators/academic-validator";

export { AcademicWorkspaceClient } from "./components/academic-workspace-client";
export { AcademicYearManagerTrigger } from "./components/academic-year-manager-dialog";
export { ClassManagementSection } from "./components/class-management-section";
export { TeacherManagementSection } from "./components/teacher-management-section";

export type {
  AcademicYearDTO,
  ClassLearningContextDTO,
  ClassSummaryDTO,
  EnrollStudentResultDTO,
  ScheduleDetailDTO,
} from "./types/academic-types";
