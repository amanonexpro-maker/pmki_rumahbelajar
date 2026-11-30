"use client";

import * as React from "react";
import {
  DetailTabs,
  PageHeader,
  SummaryStrip,
  type DetailTabItem,
} from "@/components/patterns";
import { useUrlQueryParams } from "@/hooks/use-url-query-params";
import type { TeacherDirectoryItemDTO } from "../services/teacher-service";
import type {
  AcademicYearDTO,
  ClassSummaryDTO,
  ManagedScheduleDTO,
  SubjectDTO,
} from "../types/academic-types";
import { AcademicYearManagerTrigger } from "./academic-year-manager-dialog";
import { ClassManagementSection } from "./class-management-section";
import { ScheduleManagementSection } from "./schedule-management-section";
import { SubjectManagementSection } from "./subject-management-section";
import type { TeacherLinkableUserOption } from "./teacher-form-dialog";
import { TeacherManagementSection } from "./teacher-management-section";

type AcademicTabId = "classes" | "teachers" | "subjects" | "schedules";

export interface AcademicWorkspaceClientProps {
  serviceUnitId: string;
  activeYear: AcademicYearDTO | null;
  academicYears: AcademicYearDTO[];
  classes: ClassSummaryDTO[];
  teachers: TeacherDirectoryItemDTO[];
  subjects: SubjectDTO[];
  schedules: ManagedScheduleDTO[];
  availableUsers: TeacherLinkableUserOption[];
  initialTab: string;
  canManageYears: boolean;
  canReadStudents: boolean;
  canCreateClass: boolean;
  canUpdateClass: boolean;
  canArchiveClass: boolean;
  canReadTeachers: boolean;
  canCreateTeacher: boolean;
  canUpdateTeacher: boolean;
  canManageSubjects: boolean;
  canReadSchedules: boolean;
  canCreateSchedule: boolean;
  canUpdateSchedule: boolean;
}

export function AcademicWorkspaceClient({
  serviceUnitId,
  activeYear,
  academicYears,
  classes,
  teachers,
  subjects,
  schedules,
  availableUsers,
  initialTab,
  canManageYears,
  canReadStudents,
  canCreateClass,
  canUpdateClass,
  canArchiveClass,
  canReadTeachers,
  canCreateTeacher,
  canUpdateTeacher,
  canManageSubjects,
  canReadSchedules,
  canCreateSchedule,
  canUpdateSchedule,
}: AcademicWorkspaceClientProps) {
  const { updateQuery } = useUrlQueryParams();

  const resolveInitialTab = (): AcademicTabId => {
    if (initialTab === "teachers" && canReadTeachers) return "teachers";
    if (initialTab === "subjects") return "subjects";
    if (initialTab === "schedules" && canReadSchedules) return "schedules";
    return "classes";
  };

  const [activeTab, setActiveTab] = React.useState<AcademicTabId>(resolveInitialTab);
  const [yearDialogOpen, setYearDialogOpen] = React.useState(false);

  const switchTab = (nextTab: AcademicTabId) => {
    setActiveTab(nextTab);
    updateQuery({ tab: nextTab === "classes" ? null : nextTab });
  };

  const totalCapacity = classes.reduce((acc, c) => acc + c.capacity, 0);
  const totalEnrolled = classes.reduce((acc, c) => acc + c.enrolledCount, 0);
  const activeTeacherCount = teachers.filter((t) => t.active).length;

  const assignedClassesByTeacherName = React.useMemo(() => {
    const map = new Map<string, string[]>();
    for (const cls of classes) {
      if (!cls.mainTeacherName) continue;
      const key = cls.mainTeacherName.trim().toLowerCase();
      const list = map.get(key) ?? [];
      list.push(cls.name);
      map.set(key, list);
    }
    return map;
  }, [classes]);

  const tabs: DetailTabItem[] = [
    { id: "classes", label: "Kelas", count: classes.length },
    ...(canReadTeachers
      ? [{ id: "teachers", label: "Pengajar", count: teachers.length }]
      : []),
    { id: "subjects", label: "Kurikulum", count: subjects.length },
    ...(canReadSchedules
      ? [{ id: "schedules", label: "Jadwal", count: schedules.length }]
      : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kelas & Pengajar"
        description={`Pengelolaan kelas, pengajar, kurikulum, dan jadwal belajar pada Tahun Ajaran ${activeYear?.name ?? "Aktif"}.`}
        primaryAction={
          canManageYears ? (
            <AcademicYearManagerTrigger
              serviceUnitId={serviceUnitId}
              academicYears={academicYears}
              open={yearDialogOpen}
              onOpenChange={setYearDialogOpen}
            />
          ) : undefined
        }
      />

      <SummaryStrip
        items={[
          {
            id: "active-year",
            label: "Tahun ajaran",
            value: activeYear?.name ?? "—",
            context: "Tahun ajaran aktif",
            onClick: canManageYears ? () => setYearDialogOpen(true) : undefined,
          },
          {
            id: "classes",
            label: "Kelas aktif",
            value: classes.length,
            context: activeYear ? `TA ${activeYear.name}` : "Unit layanan",
            onClick: () => switchTab("classes"),
          },
          {
            id: "enrolled",
            label: "Keterisian kursi",
            value: `${totalEnrolled}/${totalCapacity}`,
            context: "Peserta didik aktif",
            href: canReadStudents ? "/workspace/students" : undefined,
          },
          {
            id: "teachers",
            label: "Pengajar aktif",
            value: activeTeacherCount,
            context: `Dari ${teachers.length} tercatat`,
            onClick: canReadTeachers ? () => switchTab("teachers") : undefined,
          },
        ]}
        ariaLabel="Ringkasan kelas dan pengajar"
        bordered
      />

      <DetailTabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={(nextTab) => {
          if (
            nextTab === "classes" ||
            nextTab === "teachers" ||
            nextTab === "subjects" ||
            nextTab === "schedules"
          ) {
            switchTab(nextTab);
          }
        }}
        ariaLabel="Tab pengelolaan akademik"
      />

      {activeTab === "classes" && (
        <ClassManagementSection
          serviceUnitId={serviceUnitId}
          academicYearId={activeYear?.id ?? null}
          classes={classes}
          teachers={teachers}
          canCreate={canCreateClass}
          canUpdate={canUpdateClass}
          canArchive={canArchiveClass}
        />
      )}

      {activeTab === "teachers" && canReadTeachers && (
        <TeacherManagementSection
          serviceUnitId={serviceUnitId}
          teachers={teachers}
          assignedClassesByTeacherName={assignedClassesByTeacherName}
          availableUsers={availableUsers}
          canCreate={canCreateTeacher}
          canUpdate={canUpdateTeacher}
        />
      )}

      {activeTab === "subjects" && (
        <SubjectManagementSection
          serviceUnitId={serviceUnitId}
          subjects={subjects}
          canManage={canManageSubjects}
        />
      )}

      {activeTab === "schedules" && canReadSchedules && (
        <ScheduleManagementSection
          serviceUnitId={serviceUnitId}
          schedules={schedules}
          classes={classes}
          subjects={subjects}
          teachers={teachers}
          canCreate={canCreateSchedule}
          canUpdate={canUpdateSchedule}
        />
      )}
    </div>
  );
}
