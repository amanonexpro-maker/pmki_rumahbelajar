import type { ReportStatus } from "@/lib/status";
import type { DataClassification } from "@/server/permissions";

export type ReportTypeCode =
  | "ACTIVITY"
  | "ATTENDANCE"
  | "STUDENT_DEVELOPMENT"
  | "STAKEHOLDER"
  | "FINANCIAL";

export const REPORT_TYPE_LABELS: Record<ReportTypeCode, string> = {
  ACTIVITY: "Kegiatan belajar",
  ATTENDANCE: "Rekap kehadiran",
  STUDENT_DEVELOPMENT: "Perkembangan peserta",
  STAKEHOLDER: "Pemangku kepentingan",
  FINANCIAL: "Laporan keuangan",
};

export type ReportSortOption =
  | "PRIORITY"
  | "UPDATED_DESC"
  | "PERIOD_DESC"
  | "PERIOD_ASC"
  | "TITLE_ASC";

export const REPORT_SORT_LABELS: Record<ReportSortOption, string> = {
  PRIORITY: "Urutkan: Prioritas tindakan",
  UPDATED_DESC: "Urutkan: Terbaru diperbarui",
  PERIOD_DESC: "Urutkan: Periode terbaru",
  PERIOD_ASC: "Urutkan: Periode terlama",
  TITLE_ASC: "Urutkan: Judul (A–Z)",
};

export interface ReportWorkflowLogDTO {
  id: string;
  reportId: string;
  action: string;
  fromStatus: ReportStatus | null;
  toStatus: ReportStatus;
  comment: string | null;
  actorId: string;
  actorName: string;
  createdAt: string;
}

export interface ReportAggregateMetricsDTO {
  activeStudentsCount: number;
  recordedAttendanceSessionsCount: number;
  developmentNotesCount: number;
}

export interface GovernanceWorkspaceSummaryDTO {
  totalCount: number;
  inProgressCount: number;
  approvedCount: number;
}

export interface ReportDTO {
  id: string;
  organizationId: string;
  serviceUnitId: string;
  title: string;
  reportType: ReportTypeCode;
  reportTypeLabel: string;
  period: string;
  periodStart: string | null;
  periodEnd: string | null;
  summary: string;
  status: ReportStatus;
  classification: DataClassification;
  createdBy: string | null;
  creatorName: string;
  createdAt: string;
  updatedAt: string;
  workflowLogs: ReportWorkflowLogDTO[];
}

