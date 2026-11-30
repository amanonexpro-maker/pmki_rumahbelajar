/**
 * Governance Domain Public API (11 §16).
 * Cross-domain consumers MUST ONLY import from this barrel file.
 */
export const DOMAIN_NAME = "governance" as const;

export {
  archiveGovernanceReportDraft,
  createGovernanceReport,
  generateStakeholderPublicationDraftFromReport,
  getGovernanceOperationalMetrics,
  getGovernanceWorkspaceSummary,
  isValidReportWorkflowTransition,
  listGovernanceReportsForWorkspace,
  transitionGovernanceReportStatus,
  updateGovernanceReportDraft,
} from "./services/governance-service";

export {
  archiveGovernanceReportDraftAction,
  createGovernanceReportAction,
  generatePublicationFromReportAction,
  transitionGovernanceReportStatusAction,
  updateGovernanceReportDraftAction,
} from "./actions/governance-actions";

export {
  authorizeApproveReportWithSoD,
  authorizeCreateReport,
  authorizeReadReports,
  authorizeReviewOrValidateReportWithSoD,
  canApproveReportWithSoD,
  canCreateReport,
  canReadReports,
  canReviewReportWithSoD,
} from "./permissions/governance-policy";

export {
  archiveReportDraftSchema,
  createReportSchema,
  DATA_CLASSIFICATION_VALUES,
  REPORT_STATUS_VALUES,
  REPORT_TYPE_VALUES,
  transitionReportStatusSchema,
  updateReportDraftSchema,
  type ArchiveReportDraftInput,
  type CreateReportInput,
  type TransitionReportStatusInput,
  type UpdateReportDraftInput,
} from "./validators/governance-validator";

export {
  REPORT_TYPE_LABELS,
  type GovernanceWorkspaceSummaryDTO,
  type ReportAggregateMetricsDTO,
  type ReportDTO,
  type ReportTypeCode,
  type ReportWorkflowLogDTO,
} from "./types/governance-types";

export { GovernanceWorkspaceClient } from "./components/governance-workspace-client";

