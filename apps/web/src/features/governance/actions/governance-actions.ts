"use server";

import { revalidatePath } from "next/cache";
import { getHumanErrorMessage } from "@/lib/messages";
import type { ReportStatus } from "@/lib/status";
import { getCurrentSession } from "@/server/auth/session";
import { fail, ok, type ActionResult } from "@/server/contracts/result";
import { authorizeCreateReport } from "../permissions/governance-policy";
import {
  archiveGovernanceReportDraft,
  createGovernanceReport,
  generateStakeholderPublicationDraftFromReport,
  getGovernanceOperationalMetrics,
  transitionGovernanceReportStatus,
  updateGovernanceReportDraft,
} from "../services/governance-service";
import type {
  ReportAggregateMetricsDTO,
  ReportDTO,
} from "../types/governance-types";
import { periodRangeQuerySchema } from "../validators/governance-validator";

/**
 * Thin Server Actions for Governance Domain (09 §6–8).
 */
export async function createGovernanceReportAction(
  payload: unknown
): Promise<ActionResult<ReportDTO>> {
  const session = await getCurrentSession();
  const result = await createGovernanceReport(session, payload);
  if (result.success) {
    revalidatePath("/workspace/reports");
    revalidatePath("/workspace");
  }
  return result;
}

export async function updateGovernanceReportDraftAction(
  payload: unknown
): Promise<ActionResult<ReportDTO>> {
  const session = await getCurrentSession();
  const result = await updateGovernanceReportDraft(session, payload);
  if (result.success) {
    revalidatePath("/workspace/reports");
    revalidatePath("/workspace");
  }
  return result;
}

export async function archiveGovernanceReportDraftAction(
  payload: unknown
): Promise<ActionResult<{ reportId: string }>> {
  const session = await getCurrentSession();
  const result = await archiveGovernanceReportDraft(session, payload);
  if (result.success) {
    revalidatePath("/workspace/reports");
    revalidatePath("/workspace");
  }
  return result;
}

export async function transitionGovernanceReportStatusAction(
  payload: unknown
): Promise<
  ActionResult<{
    reportId: string;
    previousStatus: ReportStatus;
    newStatus: ReportStatus;
    workflowLogId: string;
  }>
> {
  const session = await getCurrentSession();
  const result = await transitionGovernanceReportStatus(session, payload);
  if (result.success) {
    revalidatePath("/workspace/reports");
  }
  return result;
}

export async function generatePublicationFromReportAction(
  reportId: string
): Promise<ActionResult<{ publicationId: string; title: string }>> {
  const session = await getCurrentSession();
  const result = await generateStakeholderPublicationDraftFromReport(
    session,
    reportId
  );
  if (result.success) {
    revalidatePath("/workspace/publishing");
  }
  return result;
}

export async function getGovernanceMetricsForPeriodAction(
  rawRange?: unknown
): Promise<ActionResult<ReportAggregateMetricsDTO>> {
  const parsed = periodRangeQuerySchema.safeParse(rawRange ?? {});
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ??
        getHumanErrorMessage("VALIDATION_FAILED")
    );
  }

  const session = await getCurrentSession();
  const primaryUnitId = session?.memberships[0]?.serviceUnitId;
  if (!session || !primaryUnitId) {
    return fail("UNAUTHORIZED", getHumanErrorMessage("UNAUTHORIZED"));
  }

  const authz = authorizeCreateReport(session, primaryUnitId);
  if (!authz.success) return authz;

  const metrics = await getGovernanceOperationalMetrics(session, parsed.data);
  return ok(metrics);
}

