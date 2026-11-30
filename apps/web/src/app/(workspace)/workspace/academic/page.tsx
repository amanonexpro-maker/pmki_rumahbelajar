import type { Metadata } from "next";
import { EmptyState } from "@/components/compositions";
import { Building2 } from "lucide-react";
import {
  AcademicWorkspaceClient,
  canArchiveClass,
  canCreateClass,
  canCreateTeacher,
  canManageAcademicYears,
  canUpdateClass,
  canUpdateTeacher,
  listAcademicYears,
  listClassesForServiceUnit,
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
    "Pengelolaan tahun ajaran, kelas aktif, kapasitas peserta didik, dan pengajar Rumah Belajar PMKI.",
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

  const [academicYears, teachersRes, unitUserIds] = await Promise.all([
    listAcademicYears(primaryUnitId),
    listTeachersForManagement(session, primaryUnitId),
    listActiveUserIdsForServiceUnit(primaryUnitId),
  ]);

  const activeYear = academicYears.find((y) => y.active) ?? academicYears[0] ?? null;

  const [classes, availableUsers] = await Promise.all([
    listClassesForServiceUnit(primaryUnitId, activeYear?.id),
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
    />
  );
}
