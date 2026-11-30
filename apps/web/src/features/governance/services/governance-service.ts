import { listAttendanceSessionHistory } from "@/features/attendance";
import { recordAuditLog, recordDomainAuditEvent } from "@/features/audit";
import { listDevelopmentNotesForWorkspace } from "@/features/development";
import { getUserNamesByIds } from "@/features/identity";
import { createPublicationDraft } from "@/features/publishing";
import { listStudentsForWorkspace } from "@/features/students";
import { getHumanErrorMessage } from "@/lib/messages";
import { REPORT_STATUS_META, type ReportStatus } from "@/lib/status";
import type { SessionUser } from "@/server/auth/session";
import { fail, ok, type ActionResult } from "@/server/contracts/result";
import { can } from "@/server/permissions";
import {
  authorizeApproveReportWithSoD,
  authorizeCreateReport,
  authorizeReadReports,
  authorizeReviewOrValidateReportWithSoD,
} from "../permissions/governance-policy";
import {
  findReportById,
  findReportsByUnitIds,
  findWorkflowLogsByReportIds,
  insertReportWithInitialLog,
  softArchiveReportDraftById,
  summarizeReportsByUnitIds,
  updateReportDraftById,
  updateReportStatusAndAppendWorkflowLog,
} from "../repositories/governance-repository";
import {
  REPORT_TYPE_LABELS,
  type GovernanceWorkspaceSummaryDTO,
  type ReportAggregateMetricsDTO,
  type ReportDTO,
  type ReportTypeCode,
  type ReportWorkflowLogDTO,
} from "../types/governance-types";
import {
  archiveReportDraftSchema,
  createReportSchema,
  transitionReportStatusSchema,
  updateReportDraftSchema,
} from "../validators/governance-validator";

/**
 * Stored Governance Report Workflow State Machine (`04 §20–21`, `11 §16`, Product Owner Rule #1):
 * DRAFT -> PROGRAM_REVIEW -> UNIT_VALIDATION -> ORGANIZATION_APPROVAL -> APPROVED / REJECTED
 */
const ALLOWED_REPORT_TRANSITIONS: Record<
  ReportStatus,
  readonly ReportStatus[]
> = {
  DRAFT: ["PROGRAM_REVIEW"],
  PROGRAM_REVIEW: ["UNIT_VALIDATION", "REJECTED"],
  UNIT_VALIDATION: ["ORGANIZATION_APPROVAL", "REJECTED"],
  ORGANIZATION_APPROVAL: ["APPROVED", "REJECTED"],
  APPROVED: [],
  REJECTED: ["DRAFT"],
};

export function isValidReportWorkflowTransition(
  from: ReportStatus,
  to: ReportStatus
): boolean {
  return ALLOWED_REPORT_TRANSITIONS[from].includes(to);
}

function isDateInPeriodRange(
  dateStr: string,
  range?: { startDate?: string | null; endDate?: string | null }
): boolean {
  if (!range?.startDate && !range?.endDate) return true;
  if (range.startDate && dateStr < range.startDate) return false;
  if (range.endDate && dateStr > range.endDate) return false;
  return true;
}

/**
 * Cross-Domain Aggregate Summary via Services ONLY (`11 §20–21`, Product Owner Rule #4).
 * Never queries `students`, `attendance_sessions`, or `development_notes` directly.
 */
export async function getGovernanceOperationalMetrics(
  user: SessionUser | null | undefined,
  range?: { startDate?: string | null; endDate?: string | null }
): Promise<ReportAggregateMetricsDTO> {
  const [studentsRes, attendanceRes, devRes] = await Promise.all([
    listStudentsForWorkspace(user, { status: "ACTIVE", pageSize: 50 }),
    listAttendanceSessionHistory(user),
    listDevelopmentNotesForWorkspace(user),
  ]);

  const recordedAttendanceSessionsCount = attendanceRes.success
    ? attendanceRes.data.filter((s) =>
        isDateInPeriodRange(s.sessionDate, range)
      ).length
    : 0;

  const developmentNotesCount = devRes.success
    ? devRes.data.filter((n) =>
        isDateInPeriodRange(n.createdAt.slice(0, 10), range)
      ).length
    : 0;

  return {
    activeStudentsCount: studentsRes.success ? studentsRes.data.totalCount : 0,
    recordedAttendanceSessionsCount,
    developmentNotesCount,
  };
}

export async function createGovernanceReport(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<ReportDTO>> {
  const parsed = createReportSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ??
        getHumanErrorMessage("VALIDATION_FAILED"),
      parsed.error.flatten().fieldErrors
    );
  }

  const membership = parsed.data.serviceUnitId
    ? user?.memberships.find(
        (m) => m.serviceUnitId === parsed.data.serviceUnitId
      )
    : user?.memberships[0];

  if (!membership || !user?.id) {
    return fail("SCOPE_DENIED", getHumanErrorMessage("SCOPE_DENIED"));
  }

  const authz = authorizeCreateReport(user, membership.serviceUnitId);
  if (!authz.success) return authz;

  const { report, log } = await insertReportWithInitialLog({
    organizationId: membership.organizationId,
    serviceUnitId: membership.serviceUnitId,
    title: parsed.data.title,
    reportType: parsed.data.reportType,
    period: parsed.data.period,
    periodStart: parsed.data.periodStart ?? null,
    periodEnd: parsed.data.periodEnd ?? null,
    summary: parsed.data.summary,
    classification: parsed.data.classification,
    actorId: user.id,
  });

  await recordAuditLog({
    organizationId: report.organizationId,
    serviceUnitId: report.serviceUnitId,
    actorId: user.id,
    action: "ReportDraftCreated",
    entityType: "report",
    entityId: report.id,
    description: `Menyusun draft laporan "${report.title}" (${report.period}).`,
    metadata: {
      reportType: report.reportType,
      period: report.period,
      periodStart: report.periodStart ?? null,
      periodEnd: report.periodEnd ?? null,
      classification: report.classification,
    },
  });

  const typeCode = report.reportType as ReportTypeCode;
  return ok({
    id: report.id,
    organizationId: report.organizationId,
    serviceUnitId: report.serviceUnitId,
    title: report.title,
    reportType: typeCode,
    reportTypeLabel: REPORT_TYPE_LABELS[typeCode] ?? typeCode,
    period: report.period,
    periodStart: report.periodStart ?? null,
    periodEnd: report.periodEnd ?? null,
    summary: report.summary,
    status: report.status as ReportStatus,
    classification: report.classification,
    createdBy: report.createdBy,
    creatorName: user.name,
    createdAt: report.createdAt.toISOString(),
    updatedAt: report.updatedAt.toISOString(),
    workflowLogs: [
      {
        id: log.id,
        reportId: report.id,
        action: log.action,
        fromStatus: null,
        toStatus: log.toStatus as ReportStatus,
        comment: log.comment,
        actorId: log.actorId,
        actorName: user.name,
        createdAt: log.createdAt.toISOString(),
      },
    ],
  });
}

export async function updateGovernanceReportDraft(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<ReportDTO>> {
  const parsed = updateReportDraftSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ??
        getHumanErrorMessage("VALIDATION_FAILED"),
      parsed.error.flatten().fieldErrors
    );
  }

  const report = await findReportById(parsed.data.reportId);
  if (!report) {
    return fail("RESOURCE_NOT_FOUND", "Dokumen laporan tidak ditemukan.");
  }

  const authz = authorizeCreateReport(user, report.serviceUnitId);
  if (!authz.success) return authz;

  if (report.status !== "DRAFT") {
    return fail(
      "RESOURCE_CONFLICT",
      "Hanya laporan berstatus Draft laporan yang dapat diubah. Kembalikan ke draft revisi terlebih dahulu bila laporan ditolak."
    );
  }

  if (!user?.id) {
    return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));
  }

  const updated = await updateReportDraftById({
    reportId: report.id,
    title: parsed.data.title,
    reportType: parsed.data.reportType,
    period: parsed.data.period,
    periodStart: parsed.data.periodStart ?? null,
    periodEnd: parsed.data.periodEnd ?? null,
    summary: parsed.data.summary,
    classification: parsed.data.classification,
    actorId: user.id,
  });

  if (!updated) {
    return fail(
      "RESOURCE_CONFLICT",
      "Draft laporan tidak dapat diperbarui karena statusnya telah berubah."
    );
  }

  await recordAuditLog({
    organizationId: updated.organizationId,
    serviceUnitId: updated.serviceUnitId,
    actorId: user.id,
    action: "ReportDraftUpdated",
    entityType: "report",
    entityId: updated.id,
    description: `Memperbarui draft laporan "${updated.title}" (${updated.period}).`,
    metadata: {
      reportType: updated.reportType,
      period: updated.period,
      periodStart: updated.periodStart ?? null,
      periodEnd: updated.periodEnd ?? null,
      classification: updated.classification,
    },
  });

  const typeCode = updated.reportType as ReportTypeCode;
  return ok({
    id: updated.id,
    organizationId: updated.organizationId,
    serviceUnitId: updated.serviceUnitId,
    title: updated.title,
    reportType: typeCode,
    reportTypeLabel: REPORT_TYPE_LABELS[typeCode] ?? typeCode,
    period: updated.period,
    periodStart: updated.periodStart ?? null,
    periodEnd: updated.periodEnd ?? null,
    summary: updated.summary,
    status: updated.status as ReportStatus,
    classification: updated.classification,
    createdBy: updated.createdBy,
    creatorName: user.name,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
    workflowLogs: [],
  });
}

export async function archiveGovernanceReportDraft(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<{ reportId: string }>> {
  const parsed = archiveReportDraftSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ??
        getHumanErrorMessage("VALIDATION_FAILED")
    );
  }

  const report = await findReportById(parsed.data.reportId);
  if (!report) {
    return fail("RESOURCE_NOT_FOUND", "Dokumen laporan tidak ditemukan.");
  }

  const authz = authorizeCreateReport(user, report.serviceUnitId);
  if (!authz.success) return authz;

  if (report.status !== "DRAFT" && report.status !== "REJECTED") {
    return fail(
      "RESOURCE_CONFLICT",
      "Hanya laporan berstatus Draft laporan atau Ditolak yang dapat diarsipkan."
    );
  }

  if (!user?.id) {
    return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));
  }

  const archived = await softArchiveReportDraftById({
    reportId: report.id,
    actorId: user.id,
  });
  if (!archived) {
    return fail("RESOURCE_NOT_FOUND", "Dokumen laporan sudah diarsipkan.");
  }

  await recordAuditLog({
    organizationId: report.organizationId,
    serviceUnitId: report.serviceUnitId,
    actorId: user.id,
    action: "ReportDraftArchived",
    entityType: "report",
    entityId: report.id,
    description: `Mengarsipkan draft laporan "${report.title}" (${report.period}).`,
    metadata: {
      previousStatus: report.status,
      period: report.period,
    },
  });

  return ok({ reportId: archived.id });
}

/**
 * Transitions report workflow state (`DRAFT -> PROGRAM_REVIEW -> UNIT_VALIDATION -> ORGANIZATION_APPROVAL -> APPROVED / REJECTED`).
 * Enforces:
 * - Stored state machine (`isValidReportWorkflowTransition`)
 * - Separation of Duties (`createdBy !== reviewer/validator/approver`, even for PLATFORM_ADMIN)
 * - Append-only `report_workflow_logs` entry + `audit_logs`
 * - Emits `ReportApproved` domain event when reaching `APPROVED`
 */
export async function transitionGovernanceReportStatus(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<
  ActionResult<{
    reportId: string;
    previousStatus: ReportStatus;
    newStatus: ReportStatus;
    workflowLogId: string;
  }>
> {
  const parsed = transitionReportStatusSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ??
        getHumanErrorMessage("VALIDATION_FAILED"),
      parsed.error.flatten().fieldErrors
    );
  }

  const report = await findReportById(parsed.data.reportId);
  if (!report) {
    return fail("RESOURCE_NOT_FOUND", "Dokumen laporan tidak ditemukan.");
  }

  const currentStatus = report.status as ReportStatus;
  const targetStatus = parsed.data.targetStatus;

  if (!isValidReportWorkflowTransition(currentStatus, targetStatus)) {
    return fail(
      "RESOURCE_CONFLICT",
      `Perubahan status dari "${REPORT_STATUS_META[currentStatus].label}" ke "${REPORT_STATUS_META[targetStatus].label}" tidak sesuai urutan tata kelola laporan.`
    );
  }

  // Stage-specific RBAC & Separation of Duties checks
  if (targetStatus === "PROGRAM_REVIEW" || targetStatus === "DRAFT") {
    const authz = authorizeCreateReport(user, report.serviceUnitId);
    if (!authz.success) return authz;
  } else if (
    targetStatus === "UNIT_VALIDATION" ||
    targetStatus === "ORGANIZATION_APPROVAL" ||
    targetStatus === "REJECTED"
  ) {
    // SoD: Report creator CANNOT validate or review their own report (Product Owner Rule #2)
    const authz = authorizeReviewOrValidateReportWithSoD(
      user,
      report.serviceUnitId,
      report.createdBy
    );
    if (!authz.success) return authz;
  } else if (targetStatus === "APPROVED") {
    // Final Approval SoD (`05 §15, §21`, `10 §23`): Creator CANNOT approve their own report
    const authz = authorizeApproveReportWithSoD(
      user,
      report.serviceUnitId,
      report.createdBy
    );
    if (!authz.success) return authz;
  }

  if (!user?.id) {
    return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));
  }

  const actionCode =
    targetStatus === "PROGRAM_REVIEW"
      ? "SUBMITTED_FOR_PROGRAM_REVIEW"
      : targetStatus === "UNIT_VALIDATION"
        ? "PROGRAM_REVIEW_VALIDATED"
        : targetStatus === "ORGANIZATION_APPROVAL"
          ? "UNIT_VALIDATED"
          : targetStatus === "APPROVED"
            ? "APPROVED"
            : targetStatus === "REJECTED"
              ? "REJECTED"
              : "REOPENED_TO_DRAFT";

  const { report: updated, log } = await updateReportStatusAndAppendWorkflowLog(
    {
      reportId: report.id,
      fromStatus: currentStatus,
      toStatus: targetStatus,
      action: actionCode,
      comment: parsed.data.comment ?? null,
      actorId: user.id,
    }
  );

  if (targetStatus === "APPROVED") {
    await recordDomainAuditEvent({
      name: "ReportApproved",
      organizationId: report.organizationId,
      serviceUnitId: report.serviceUnitId,
      actorId: user.id,
      entityType: "report",
      entityId: report.id,
      description: `Menyetujui pengesahan akhir laporan "${report.title}" (${report.period}).`,
      metadata: {
        previousStatus: currentStatus,
        newStatus: targetStatus,
        workflowLogId: log.id,
        comment: parsed.data.comment ?? null,
      },
    });
  } else {
    await recordAuditLog({
      organizationId: report.organizationId,
      serviceUnitId: report.serviceUnitId,
      actorId: user.id,
      action: "ReportWorkflowTransitioned",
      entityType: "report",
      entityId: report.id,
      description: `Mengubah status laporan "${report.title}" dari ${REPORT_STATUS_META[currentStatus].label} menjadi ${REPORT_STATUS_META[targetStatus].label}.`,
      metadata: {
        previousStatus: currentStatus,
        newStatus: targetStatus,
        workflowLogId: log.id,
        comment: parsed.data.comment ?? null,
      },
    });
  }

  return ok({
    reportId: updated.id,
    previousStatus: currentStatus,
    newStatus: updated.status as ReportStatus,
    workflowLogId: log.id,
  });
}

/**
 * Allowed Cross-Domain Integration (`11 §20`: Governance -> Publishing via PublishingService).
 * Generates an editorial publication draft from an `APPROVED` report summary.
 */
export async function generateStakeholderPublicationDraftFromReport(
  user: SessionUser | null | undefined,
  reportId: string
): Promise<ActionResult<{ publicationId: string; title: string }>> {
  const report = await findReportById(reportId);
  if (!report) {
    return fail("RESOURCE_NOT_FOUND", "Dokumen laporan tidak ditemukan.");
  }

  if (report.status !== "APPROVED") {
    return fail(
      "POLICY_DENIED",
      "Hanya laporan yang telah berstatus Disetujui yang dapat diteruskan menjadi ringkasan publikasi."
    );
  }

  const pubRes = await createPublicationDraft(user, {
    serviceUnitId: report.serviceUnitId,
    title: `Ringkasan Capaian: ${report.title} (${report.period})`,
    category: "BERITA",
    excerpt: report.summary.slice(0, 160),
    content: report.summary,
  });

  if (!pubRes.success) return pubRes;
  return ok({
    publicationId: pubRes.data.id,
    title: pubRes.data.title,
  });
}

export async function listGovernanceReportsForWorkspace(
  user: SessionUser | null | undefined,
  filters: {
    search?: string;
    status?: string;
    reportType?: string;
    sort?: string;
  } = {}
): Promise<ActionResult<ReportDTO[]>> {
  const authz = authorizeReadReports(user);
  if (!authz.success) return authz;

  const serviceUnitIds = Array.from(
    new Set((user?.memberships ?? []).map((m) => m.serviceUnitId))
  );
  if (serviceUnitIds.length === 0) {
    return fail("SCOPE_DENIED", getHumanErrorMessage("SCOPE_DENIED"));
  }

  const rows = await findReportsByUnitIds({
    serviceUnitIds,
    status: filters.status,
    reportType: filters.reportType,
  });

  const hasInternalGovernanceAccess =
    can(user, "report.create") ||
    can(user, "report.review") ||
    can(user, "report.approve") ||
    can(user, "audit.read");

  const REPORT_SORT_PRIORITY: Record<ReportStatus, number> = {
    ORGANIZATION_APPROVAL: 0,
    UNIT_VALIDATION: 1,
    PROGRAM_REVIEW: 2,
    REJECTED: 3,
    DRAFT: 4,
    APPROVED: 5,
  };

  const sortOption = filters.sort ?? "UPDATED_DESC";
  const getPeriodSortKey = (r: {
    periodStart?: string | null;
    createdAt: Date;
  }) => r.periodStart ?? r.createdAt.toISOString().slice(0, 10);

  const searchLower = filters.search?.trim().toLowerCase() ?? "";
  const filteredRows = rows
    .filter((r) => {
      if (!hasInternalGovernanceAccess) {
        if (
          r.status !== "APPROVED" ||
          (r.classification !== "STAKEHOLDER" && r.classification !== "PUBLIC")
        ) {
          return false;
        }
      }
      if (!searchLower) return true;
      return (
        r.title.toLowerCase().includes(searchLower) ||
        r.period.toLowerCase().includes(searchLower) ||
        r.summary.toLowerCase().includes(searchLower)
      );
    })
    .sort((a, b) => {
      if (sortOption === "UPDATED_DESC") {
        return b.updatedAt.getTime() - a.updatedAt.getTime();
      }
      if (sortOption === "PERIOD_DESC") {
        const cmp = getPeriodSortKey(b).localeCompare(getPeriodSortKey(a));
        return cmp !== 0 ? cmp : b.updatedAt.getTime() - a.updatedAt.getTime();
      }
      if (sortOption === "PERIOD_ASC") {
        const cmp = getPeriodSortKey(a).localeCompare(getPeriodSortKey(b));
        return cmp !== 0 ? cmp : a.updatedAt.getTime() - b.updatedAt.getTime();
      }
      if (sortOption === "TITLE_ASC") {
        return a.title.localeCompare(b.title, "id");
      }
      const prioA = REPORT_SORT_PRIORITY[a.status as ReportStatus] ?? 99;
      const prioB = REPORT_SORT_PRIORITY[b.status as ReportStatus] ?? 99;
      if (prioA !== prioB) return prioA - prioB;
      return b.updatedAt.getTime() - a.updatedAt.getTime();
    });

  const reportIds = filteredRows.map((r) => r.id);
  const rawLogs = await findWorkflowLogsByReportIds(reportIds);

  const userIdsToResolve = [
    ...filteredRows.map((r) => r.createdBy ?? ""),
    ...rawLogs.map((l) => l.actorId),
  ].filter(Boolean);
  const userNameMap = await getUserNamesByIds(userIdsToResolve);

  const logsByReportId = new Map<string, ReportWorkflowLogDTO[]>();
  for (const log of rawLogs) {
    const list = logsByReportId.get(log.reportId) ?? [];
    list.push({
      id: log.id,
      reportId: log.reportId,
      action: log.action,
      fromStatus: (log.fromStatus as ReportStatus | null) ?? null,
      toStatus: log.toStatus as ReportStatus,
      comment: log.comment,
      actorId: log.actorId,
      actorName: userNameMap.get(log.actorId) ?? "Pengurus PMKI",
      createdAt: log.createdAt.toISOString(),
    });
    logsByReportId.set(log.reportId, list);
  }

  const items: ReportDTO[] = filteredRows.map((row) => {
    const typeCode = row.reportType as ReportTypeCode;
    return {
      id: row.id,
      organizationId: row.organizationId,
      serviceUnitId: row.serviceUnitId,
      title: row.title,
      reportType: typeCode,
      reportTypeLabel: REPORT_TYPE_LABELS[typeCode] ?? typeCode,
      period: row.period,
      periodStart: row.periodStart ?? null,
      periodEnd: row.periodEnd ?? null,
      summary: row.summary,
      status: row.status as ReportStatus,
      classification: row.classification,
      createdBy: row.createdBy,
      creatorName:
        (row.createdBy ? userNameMap.get(row.createdBy) : null) ??
        "Penyusun Laporan",
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      workflowLogs: logsByReportId.get(row.id) ?? [],
    };
  });

  return ok(items);
}

export async function getGovernanceWorkspaceSummary(
  user: SessionUser | null | undefined
): Promise<GovernanceWorkspaceSummaryDTO> {
  const authz = authorizeReadReports(user);
  if (!authz.success) {
    return { totalCount: 0, inProgressCount: 0, approvedCount: 0 };
  }

  const serviceUnitIds = Array.from(
    new Set((user?.memberships ?? []).map((m) => m.serviceUnitId))
  );
  if (serviceUnitIds.length === 0) {
    return { totalCount: 0, inProgressCount: 0, approvedCount: 0 };
  }

  const hasInternalGovernanceAccess =
    can(user, "report.create") ||
    can(user, "report.review") ||
    can(user, "report.approve") ||
    can(user, "audit.read");

  return summarizeReportsByUnitIds(serviceUnitIds, {
    stakeholderOnly: !hasInternalGovernanceAccess,
  });
}

