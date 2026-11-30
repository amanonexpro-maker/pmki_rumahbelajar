"use client";

import * as React from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Newspaper,
  Pencil,
  Send,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { StatusBadge } from "@/components/compositions";
import {
  DecisionHistory,
  FormBottomSheet,
  WorkflowProgress,
} from "@/components/patterns";
import { Button, Icon } from "@/components/ui";
import { PRIVACY_MESSAGES } from "@/lib/messages";
import { formatPeriodRangeID } from "@/lib/period";
import type { ReportStatus } from "@/lib/status";
import type { ReportDTO } from "../types/governance-types";
import {
  buildReportStages,
  mapWorkflowLogsToDecisionHistory,
} from "../utils/workflow-utils";

export interface GovernanceDetailSheetProps {
  report: ReportDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentUserId: string;
  canCreate: boolean;
  canReview: boolean;
  canApprove: boolean;
  canCreatePublication: boolean;
  isOffline: boolean;
  pending: boolean;
  hasGeneratedPublication: boolean;
  onEditDraft: (report: ReportDTO) => void;
  onArchiveDraft: (report: ReportDTO) => void;
  onOpenDecision: (
    report: ReportDTO,
    targetStatus: ReportStatus,
    actionTitle: string
  ) => void;
  onGeneratePublication: (reportId: string) => void;
}

interface DetailFooterActionsProps {
  report: ReportDTO;
  isCreator: boolean;
  canCreate: boolean;
  canReview: boolean;
  canApprove: boolean;
  canCreatePublication: boolean;
  actionDisabled: boolean;
  hasGeneratedPublication: boolean;
  isMobile: boolean;
  onRequestArchive: () => void;
  onEditDraft: () => void;
  onOpenDecision: (targetStatus: ReportStatus, actionTitle: string) => void;
  onGeneratePublication: () => void;
  onClose: () => void;
}

const REVIEW_STAGE_CONFIG: Partial<
  Record<
    ReportStatus,
    { targetStatus: ReportStatus; actionTitle: string; label: string; isFinal?: boolean }
  >
> = {
  PROGRAM_REVIEW: {
    targetStatus: "UNIT_VALIDATION",
    actionTitle: "Teruskan ke tahap validasi unit",
    label: "Teruskan ke validasi unit",
  },
  UNIT_VALIDATION: {
    targetStatus: "ORGANIZATION_APPROVAL",
    actionTitle: "Validasi unit & ajukan persetujuan organisasi",
    label: "Validasi unit",
  },
  ORGANIZATION_APPROVAL: {
    targetStatus: "APPROVED",
    actionTitle: "Berikan persetujuan akhir laporan",
    label: "Setujui laporan",
    isFinal: true,
  },
};

function DetailFooterActions({
  report,
  isCreator,
  canCreate,
  canReview,
  canApprove,
  canCreatePublication,
  actionDisabled,
  hasGeneratedPublication,
  isMobile,
  onRequestArchive,
  onEditDraft,
  onOpenDecision,
  onGeneratePublication,
  onClose,
}: DetailFooterActionsProps) {
  const fullWidth = isMobile;
  const reviewConfig = REVIEW_STAGE_CONFIG[report.status];
  const canActOnReviewStage =
    Boolean(reviewConfig) &&
    !isCreator &&
    (reviewConfig?.isFinal ? canApprove : canReview || canApprove);

  return (
    <div
      className={
        isMobile
          ? "flex flex-col-reverse gap-2 w-full"
          : "flex flex-wrap items-center justify-end gap-2 w-full"
      }
    >
      <Button
        type="button"
        variant="ghost"
        size="sm"
        fullWidth={fullWidth}
        onClick={onClose}
      >
        Tutup
      </Button>

      {report.status === "DRAFT" && canCreate && (
        <>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            fullWidth={fullWidth}
            disabled={actionDisabled}
            onClick={onRequestArchive}
            leftIcon={<Icon icon={Trash2} size="xs" />}
            className="text-muted-foreground hover:text-danger"
          >
            Arsipkan
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            fullWidth={fullWidth}
            disabled={actionDisabled}
            onClick={onEditDraft}
            leftIcon={<Icon icon={Pencil} size="xs" />}
          >
            Ubah draft
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            fullWidth={fullWidth}
            disabled={actionDisabled}
            onClick={() =>
              onOpenDecision("PROGRAM_REVIEW", "Ajukan tinjauan laporan")
            }
            leftIcon={<Icon icon={Send} size="xs" />}
          >
            Ajukan tinjauan
          </Button>
        </>
      )}

      {report.status === "REJECTED" && canCreate && (
        <>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            fullWidth={fullWidth}
            disabled={actionDisabled}
            onClick={onRequestArchive}
            leftIcon={<Icon icon={Trash2} size="xs" />}
            className="text-muted-foreground hover:text-danger"
          >
            Arsipkan
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            fullWidth={fullWidth}
            disabled={actionDisabled}
            onClick={() =>
              onOpenDecision("DRAFT", "Kembalikan ke draft revisi")
            }
          >
            Revisi kembali ke draft
          </Button>
        </>
      )}

      {reviewConfig && canActOnReviewStage && (
        <>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            fullWidth={fullWidth}
            disabled={actionDisabled}
            onClick={() =>
              onOpenDecision("REJECTED", "Tolak & kembalikan laporan")
            }
            leftIcon={<Icon icon={XCircle} size="xs" />}
            className="text-danger hover:text-danger"
          >
            Tolak laporan
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            fullWidth={fullWidth}
            disabled={actionDisabled}
            onClick={() =>
              onOpenDecision(reviewConfig.targetStatus, reviewConfig.actionTitle)
            }
            leftIcon={
              <Icon
                icon={reviewConfig.isFinal ? CheckCircle2 : ShieldCheck}
                size="xs"
              />
            }
          >
            {reviewConfig.label}
          </Button>
        </>
      )}

      {report.status === "APPROVED" && canCreatePublication && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          fullWidth={fullWidth}
          disabled={actionDisabled || hasGeneratedPublication}
          onClick={onGeneratePublication}
          leftIcon={<Icon icon={Newspaper} size="xs" />}
        >
          {hasGeneratedPublication
            ? "Draft publikasi dibuat"
            : "Buat draft publikasi ringkasan"}
        </Button>
      )}
    </div>
  );
}

export function GovernanceDetailSheet({
  report,
  open,
  onOpenChange,
  currentUserId,
  canCreate,
  canReview,
  canApprove,
  canCreatePublication,
  isOffline,
  pending,
  hasGeneratedPublication,
  onEditDraft,
  onArchiveDraft,
  onOpenDecision,
  onGeneratePublication,
}: GovernanceDetailSheetProps) {
  const [confirmArchiveId, setConfirmArchiveId] = React.useState<string | null>(
    null
  );
  const [expandedHistoryId, setExpandedHistoryId] = React.useState<
    string | null
  >(null);

  if (!report) return null;

  const confirmArchive = open && confirmArchiveId === report.id;
  const isHistoryExpanded = open && expandedHistoryId === report.id;
  const isCreator = report.createdBy === currentUserId;
  const actionDisabled = isOffline || pending;
  const isSoDBlocked =
    isCreator &&
    ((report.status === "PROGRAM_REVIEW" && (canReview || canApprove)) ||
      (report.status === "UNIT_VALIDATION" && (canReview || canApprove)) ||
      (report.status === "ORGANIZATION_APPROVAL" && canApprove));

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setConfirmArchiveId(null);
      setExpandedHistoryId(null);
    }
    onOpenChange(nextOpen);
  };

  return (
    <FormBottomSheet
      open={open}
      onOpenChange={handleOpenChange}
      title={report.title}
      description={`${report.reportTypeLabel} · ${report.period} · Oleh ${report.creatorName}`}
      dialogClassName="max-w-2xl md:h-[min(82vh,680px)]"
      bodyClassName="flex-1"
      footer={(_formId, isMobile) => (
        <DetailFooterActions
          report={report}
          isCreator={isCreator}
          canCreate={canCreate}
          canReview={canReview}
          canApprove={canApprove}
          canCreatePublication={canCreatePublication}
          actionDisabled={actionDisabled}
          hasGeneratedPublication={hasGeneratedPublication}
          isMobile={isMobile}
          onRequestArchive={() =>
            setConfirmArchiveId((prev) =>
              prev === report.id ? null : report.id
            )
          }
          onEditDraft={() => {
            handleOpenChange(false);
            onEditDraft(report);
          }}
          onOpenDecision={(targetStatus, actionTitle) =>
            onOpenDecision(report, targetStatus, actionTitle)
          }
          onGeneratePublication={() => onGeneratePublication(report.id)}
          onClose={() => handleOpenChange(false)}
        />
      )}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StatusBadge domain="report" status={report.status} />
          <span className="text-xs text-muted-foreground">
            Periode: {report.period}
            {(() => {
              const range = formatPeriodRangeID(
                report.periodStart,
                report.periodEnd
              );
              return range ? ` (${range})` : "";
            })()}
          </span>
        </div>

        {isSoDBlocked && (
          <div
            role="status"
            className="rounded-control border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-secondary-foreground"
          >
            {PRIVACY_MESSAGES.sodApprovalRestricted}
          </div>
        )}

        {confirmArchive && (
          <div className="rounded-control border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger flex flex-wrap items-center justify-between gap-2">
            <span>
              Arsipkan draft laporan ini? Laporan akan disembunyikan dari daftar
              aktif.
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={actionDisabled}
                onClick={() => {
                  setConfirmArchiveId(null);
                  onArchiveDraft(report);
                }}
              >
                Ya, arsipkan
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={actionDisabled}
                onClick={() => setConfirmArchiveId(null)}
              >
                Batal
              </Button>
            </div>
          </div>
        )}

        <WorkflowProgress
          stages={buildReportStages(report.status)}
          className="sm:grid-cols-2 lg:grid-cols-2"
        />

        <div className="space-y-1.5">
          <h3 className="text-xs font-semibold text-secondary-foreground">
            Ringkasan capaian & evaluasi
          </h3>
          <div className="rounded-control border border-border-subtle bg-surface-subtle/50 p-4 text-sm text-foreground leading-relaxed whitespace-pre-line">
            {report.summary}
          </div>
        </div>

        <div className="pt-2 border-t border-border-subtle">
          <button
            type="button"
            aria-expanded={isHistoryExpanded}
            onClick={() =>
              setExpandedHistoryId((prev) =>
                prev === report.id ? null : report.id
              )
            }
            className="flex w-full items-center justify-between gap-2 rounded-control py-1.5 text-left hover:text-foreground transition-colors cursor-pointer focus-ring"
          >
            <span className="text-xs font-semibold text-secondary-foreground">
              Riwayat keputusan tata kelola ({report.workflowLogs.length}{" "}
              catatan)
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground shrink-0">
              <span>{isHistoryExpanded ? "Sembunyikan" : "Tampilkan"}</span>
              <Icon
                icon={isHistoryExpanded ? ChevronUp : ChevronDown}
                size="xs"
              />
            </span>
          </button>

          {isHistoryExpanded && (
            <div className="mt-2 space-y-2">
              <p className="text-[11px] text-muted-foreground">
                Permanen & tidak dapat diubah — setiap perubahan status tercatat
                dalam jejak audit.
              </p>
              <DecisionHistory
                entries={mapWorkflowLogsToDecisionHistory(report.workflowLogs)}
              />
            </div>
          )}
        </div>
      </div>
    </FormBottomSheet>
  );
}

