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
import type { AcademicYearDTO, ClassSummaryDTO } from "../types/academic-types";
import { AcademicYearManagerTrigger } from "./academic-year-manager-dialog";
import { ClassManagementSection } from "./class-management-section";
import type { TeacherLinkableUserOption } from "./teacher-form-dialog";
import { TeacherManagementSection } from "./teacher-management-section";

export interface AcademicWorkspaceClientProps {
  serviceUnitId: string;
  activeYear: AcademicYearDTO | null;
  academicYears: AcademicYearDTO[];
  classes: ClassSummaryDTO[];
  teachers: TeacherDirectoryItemDTO[];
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
}

export function AcademicWorkspaceClient({
  serviceUnitId,
  activeYear,
  academicYears,
  classes,
  teachers,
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
}: AcademicWorkspaceClientProps) {
  const { updateQuery } = useUrlQueryParams();
  const [activeTab, setActiveTab] = React.useState(
    initialTab === "teachers" && canReadTeachers ? "teachers" : "classes"
  );
  const [yearDialogOpen, setYearDialogOpen] = React.useState(false);

  const switchTab = (nextTab: "classes" | "teachers") => {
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
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kelas & Pengajar"
        description={`Pengelolaan kelas, kapasitas belajar, dan data pengajar pada Tahun Ajaran ${activeYear?.name ?? "Aktif"}.`}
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
        onChange={(nextTab) =>
          switchTab(nextTab === "teachers" ? "teachers" : "classes")
        }
        ariaLabel="Tab pengelolaan kelas dan pengajar"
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
    </div>
  );
}

