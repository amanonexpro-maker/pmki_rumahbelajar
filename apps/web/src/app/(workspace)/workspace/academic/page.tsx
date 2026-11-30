import type { Metadata } from "next";
import { EmptyState } from "@/components/compositions";
import { Building2 } from "lucide-react";
import {
  AcademicWorkspaceClient,
  canArchiveClass,
  canCreateClass,
  canCreateSchedule,
  canCreateTeacher,
  canManageAcademicYears,
  canManageSubjects,
  canReadSchedules,
  canUpdateClass,
  canUpdateSchedule,
  canUpdateTeacher,
  listAcademicYears,
  listClassesForServiceUnit,
  listSchedulesForManagement,
  listSubjectsForManagement,
  listTeachersForManagement,
} from "@/features/academic";
import { listActiveUnitUsersWithProfile } from "@/features/identity";
import { listActiveUserIdsForServiceUnit } from "@/features/organization";
import { requireSession } from "@/server/auth/session";
import { can } from "@/server/permissions";

export const instant = false;

export const metadata: Metadata = {
  title: "Kelas & Pengajar | PMKI",
  description:
    "Pengelolaan tahun ajaran, kelas aktif, pengajar, kurikulum, dan jadwal belajar Rumah Belajar PMKI.",
};

interface AcademicPageProps {
  searchParams: Promise<{
    tab?: string;
  }>;
}

export default async function WorkspaceAcademicPage({
  searchParams,
}: AcademicPageProps) {
  const [session, resolvedParams] = await Promise.all([
    requireSession(),
    searchParams,
  ]);
  const primaryUnitId = session.memberships[0]?.serviceUnitId;

  if (!primaryUnitId) {
    return (
      <EmptyState
        icon={Building2}
        title="Unit layanan belum terhubung."
        description="Hubungi administrator untuk menghubungkan akun Anda dengan unit layanan aktif."
      />
    );
  }

  const [academicYears, teachersRes, unitUserIds, subjects] = await Promise.all([
    listAcademicYears(primaryUnitId),
    listTeachersForManagement(session, primaryUnitId),
    listActiveUserIdsForServiceUnit(primaryUnitId),
    listSubjectsForManagement(primaryUnitId),
  ]);

  const activeYear =
    academicYears.find((y) => y.active) ?? academicYears[0] ?? null;

  const canViewSchedules = canReadSchedules(session, primaryUnitId);

  const [classes, schedules, availableUsers] = await Promise.all([
    listClassesForServiceUnit(primaryUnitId, activeYear?.id),
    canViewSchedules
      ? listSchedulesForManagement(primaryUnitId, activeYear?.id)
      : Promise.resolve([]),
    canCreateTeacher(session, primaryUnitId) ||
    canUpdateTeacher(session, primaryUnitId)
      ? listActiveUnitUsersWithProfile(unitUserIds)
      : Promise.resolve([]),
  ]);

  const teachers = teachersRes && teachersRes.success ? teachersRes.data : [];

  return (
    <AcademicWorkspaceClient
      serviceUnitId={primaryUnitId}
      activeYear={activeYear}
      academicYears={academicYears}
      classes={classes}
      teachers={teachers}
      subjects={subjects}
      schedules={schedules}
      availableUsers={availableUsers}
      initialTab={resolvedParams.tab ?? "classes"}
      canManageYears={canManageAcademicYears(session, primaryUnitId)}
      canReadStudents={can(session, "student.read", {
        serviceUnitId: primaryUnitId,
      })}
      canCreateClass={canCreateClass(session, primaryUnitId)}
      canUpdateClass={canUpdateClass(session, primaryUnitId)}
      canArchiveClass={canArchiveClass(session, primaryUnitId)}
      canReadTeachers={Boolean(teachersRes && teachersRes.success)}
      canCreateTeacher={canCreateTeacher(session, primaryUnitId)}
      canUpdateTeacher={canUpdateTeacher(session, primaryUnitId)}
      canManageSubjects={canManageSubjects(session, primaryUnitId)}
      canReadSchedules={canViewSchedules}
      canCreateSchedule={canCreateSchedule(session, primaryUnitId)}
      canUpdateSchedule={canUpdateSchedule(session, primaryUnitId)}
    />
  );
}
