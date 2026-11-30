import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { reports, reportWorkflowLogs } from "@/db/schema";
import type { ReportStatus } from "@/lib/status";
import type { DataClassification } from "@/server/permissions";
import type { ReportTypeCode } from "../types/governance-types";

/**
 * Governance Domain Repository (11 §16, §24).
 * STRICT BOUNDARY: Only queries `reports` and `report_workflow_logs`.
 * Never queries `students`, `attendance_sessions`, `development_notes`, or `publications`.
 */
export async function findReportById(reportId: string) {
  const [row] = await db
    .select()
    .from(reports)
    .where(and(eq(reports.id, reportId), isNull(reports.archivedAt)))
    .limit(1);
  return row ?? null;
}

export async function findReportsByUnitIds(params: {
  serviceUnitIds: string[];
  status?: string;
  reportType?: string;
}) {
  if (params.serviceUnitIds.length === 0) return [];
  const conditions = [
    inArray(reports.serviceUnitId, params.serviceUnitIds),
    isNull(reports.archivedAt),
  ];

  if (params.status && params.status !== "ALL") {
    if (params.status === "IN_PROGRESS") {
      conditions.push(
        inArray(reports.status, [
          "DRAFT",
          "PROGRAM_REVIEW",
          "UNIT_VALIDATION",
          "ORGANIZATION_APPROVAL",
          "REJECTED",
        ])
      );
    } else {
      conditions.push(eq(reports.status, params.status as ReportStatus));
    }
  }
  if (params.reportType && params.reportType !== "ALL") {
    conditions.push(
      eq(reports.reportType, params.reportType as ReportTypeCode)
    );
  }

  return db
    .select()
    .from(reports)
    .where(and(...conditions))
    .orderBy(desc(reports.updatedAt), desc(reports.createdAt));
}

export async function findWorkflowLogsByReportIds(reportIds: string[]) {
  if (reportIds.length === 0) return [];
  return db
    .select()
    .from(reportWorkflowLogs)
    .where(inArray(reportWorkflowLogs.reportId, reportIds))
    .orderBy(asc(reportWorkflowLogs.createdAt));
}

export async function insertReportWithInitialLog(params: {
  organizationId: string;
  serviceUnitId: string;
  title: string;
  reportType: ReportTypeCode;
  period: string;
  periodStart?: string | null;
  periodEnd?: string | null;
  summary: string;
  classification: DataClassification;
  actorId: string;
}) {
  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(reports)
      .values({
        organizationId: params.organizationId,
        serviceUnitId: params.serviceUnitId,
        title: params.title,
        reportType: params.reportType,
        period: params.period,
        periodStart: params.periodStart ?? null,
        periodEnd: params.periodEnd ?? null,
        summary: params.summary,
        status: "DRAFT",
        classification: params.classification,
        createdBy: params.actorId,
        updatedBy: params.actorId,
      })
      .returning();

    const [initialLog] = await tx
      .insert(reportWorkflowLogs)
      .values({
        reportId: created.id,
        action: "REPORT_CREATED",
        fromStatus: null,
        toStatus: "DRAFT",
        comment: "Draft laporan pelayanan disusun.",
        actorId: params.actorId,
      })
      .returning();

    return { report: created, log: initialLog };
  });
}

export async function updateReportDraftById(params: {
  reportId: string;
  title: string;
  reportType: ReportTypeCode;
  period: string;
  periodStart?: string | null;
  periodEnd?: string | null;
  summary: string;
  classification: DataClassification;
  actorId: string;
}) {
  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(reports)
      .set({
        title: params.title,
        reportType: params.reportType,
        period: params.period,
        periodStart: params.periodStart ?? null,
        periodEnd: params.periodEnd ?? null,
        summary: params.summary,
        classification: params.classification,
        updatedAt: new Date(),
        updatedBy: params.actorId,
      })
      .where(
        and(
          eq(reports.id, params.reportId),
          eq(reports.status, "DRAFT"),
          isNull(reports.archivedAt)
        )
      )
      .returning();

    if (!updated) return null;

    await tx.insert(reportWorkflowLogs).values({
      reportId: updated.id,
      action: "REPORT_DRAFT_UPDATED",
      fromStatus: "DRAFT",
      toStatus: "DRAFT",
      comment: "Draft laporan pelayanan diperbarui.",
      actorId: params.actorId,
    });

    return updated;
  });
}

export async function softArchiveReportDraftById(params: {
  reportId: string;
  actorId: string;
}) {
  const now = new Date();
  const [archived] = await db
    .update(reports)
    .set({
      archivedAt: now,
      archivedBy: params.actorId,
      updatedAt: now,
      updatedBy: params.actorId,
    })
    .where(
      and(
        eq(reports.id, params.reportId),
        inArray(reports.status, ["DRAFT", "REJECTED"]),
        isNull(reports.archivedAt)
      )
    )
    .returning();
  return archived ?? null;
}

export async function updateReportStatusAndAppendWorkflowLog(params: {
  reportId: string;
  fromStatus: ReportStatus;
  toStatus: ReportStatus;
  action: string;
  comment?: string | null;
  actorId: string;
}) {
  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(reports)
      .set({
        status: params.toStatus,
        updatedAt: new Date(),
        updatedBy: params.actorId,
      })
      .where(eq(reports.id, params.reportId))
      .returning();

    const [workflowLog] = await tx
      .insert(reportWorkflowLogs)
      .values({
        reportId: params.reportId,
        action: params.action,
        fromStatus: params.fromStatus,
        toStatus: params.toStatus,
        comment: params.comment ?? null,
        actorId: params.actorId,
      })
      .returning();

    return { report: updated, log: workflowLog };
  });
}

export async function summarizeReportsByUnitIds(
  serviceUnitIds: string[],
  options?: { stakeholderOnly?: boolean }
): Promise<{
  totalCount: number;
  inProgressCount: number;
  approvedCount: number;
}> {
  if (serviceUnitIds.length === 0) {
    return { totalCount: 0, inProgressCount: 0, approvedCount: 0 };
  }
  const rows = await db
    .select({
      status: reports.status,
      classification: reports.classification,
    })
    .from(reports)
    .where(
      and(
        inArray(reports.serviceUnitId, serviceUnitIds),
        isNull(reports.archivedAt)
      )
    );

  const visibleRows = options?.stakeholderOnly
    ? rows.filter(
        (r) =>
          r.status === "APPROVED" &&
          (r.classification === "STAKEHOLDER" || r.classification === "PUBLIC")
      )
    : rows;

  let inProgressCount = 0;
  let approvedCount = 0;
  for (const row of visibleRows) {
    if (row.status === "APPROVED") {
      approvedCount += 1;
    } else {
      inProgressCount += 1;
    }
  }

  return {
    totalCount: visibleRows.length,
    inProgressCount,
    approvedCount,
  };
}

