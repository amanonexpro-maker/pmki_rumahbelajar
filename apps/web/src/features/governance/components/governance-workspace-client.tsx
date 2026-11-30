"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudOff,
  FileCheck2,
  FileText,
  Plus,
} from "lucide-react";
import { EmptyState } from "@/components/compositions";
import {
  FeedbackBanner,
  FloatingFeedbackToast,
  PageHeader,
} from "@/components/patterns";
import { Button, Icon } from "@/components/ui";
import { useTierCGuard } from "@/hooks/use-tier-c-guard";
import {
  useUrlQueryParams,
  type QueryParamUpdates,
} from "@/hooks/use-url-query-params";
import { cn } from "@/lib/cn";
import type { PeriodAcademicYearOption } from "@/lib/period";
import { REPORT_STATUS_META, type ReportStatus } from "@/lib/status";
import {
  archiveGovernanceReportDraftAction,
  createGovernanceReportAction,
  generatePublicationFromReportAction,
  transitionGovernanceReportStatusAction,
  updateGovernanceReportDraftAction,
} from "../actions/governance-actions";
import type {
  GovernanceWorkspaceSummaryDTO,
  ReportAggregateMetricsDTO,
  ReportDTO,
} from "../types/governance-types";
import type {
  CreateReportFormValues,
  TransitionDecisionFormValues,
} from "../validators/governance-validator";
import { GovernanceDetailSheet } from "./governance-detail-sheet";
import { GovernanceFilterBar } from "./governance-filter-bar";
import { GovernanceReportTable } from "./governance-report-table";

const REPORTS_PAGE_SIZE = 10;

const DialogLoadingSkeleton = () => (
  <div
    role="status"
    aria-label="Memuat dialog..."
    className="fixed inset-0 z-50 flex items-center justify-center bg-background/50 backdrop-blur-xs p-4"
  >
    <div className="h-64 w-full max-w-lg animate-pulse rounded-card bg-surface border border-border" />
  </div>
);

const GovernanceCreateDialog = dynamic(
  () =>
    import("./governance-create-dialog").then(
      (mod) => mod.GovernanceCreateDialog
    ),
  { ssr: false, loading: DialogLoadingSkeleton }
);

const GovernanceTransitionDialog = dynamic(
  () =>
    import("./governance-transition-dialog").then(
      (mod) => mod.GovernanceTransitionDialog
    ),
  { ssr: false, loading: DialogLoadingSkeleton }
);

export interface GovernanceWorkspaceClientProps {
  reports: ReportDTO[];
  summary?: GovernanceWorkspaceSummaryDTO;
  metrics: ReportAggregateMetricsDTO;
  academicYears?: PeriodAcademicYearOption[];
  initialSearch: string;
  initialStatus: string;
  initialType: string;
  initialSort?: string;
  initialPage?: number;
  currentUserId: string;
  canCreate: boolean;
  canReview: boolean;
  canApprove: boolean;
  canCreatePublication: boolean;
}

interface FeedbackState {
  tone: "success" | "danger" | "warning";
  message: string;
}

interface DecisionDialogState {
  report: ReportDTO;
  targetStatus: ReportStatus;
  actionTitle: string;
}

function GovernanceSummaryCards({
  summary,
  activeStatus,
  onSelectStatus,
}: {
  summary: GovernanceWorkspaceSummaryDTO;
  activeStatus: string;
  onSelectStatus: (status: string) => void;
}) {
  const cards = [
    {
      id: "ALL",
      label: "Semua",
      count: summary.totalCount,
      icon: FileText,
      isActive: activeStatus === "ALL",
    },
    {
      id: "IN_PROGRESS",
      label: "Dalam proses",
      count: summary.inProgressCount,
      icon: Clock,
      isActive: activeStatus === "IN_PROGRESS",
    },
    {
      id: "APPROVED",
      label: "Disetujui",
      count: summary.approvedCount,
      icon: CheckCircle2,
      isActive: activeStatus === "APPROVED",
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
      {cards.map((card) => (
        <button
          key={card.id}
          type="button"
          onClick={() => onSelectStatus(card.id)}
          aria-pressed={card.isActive}
          className={cn(
            "rounded-card border p-3 sm:p-4 text-left transition-colors cursor-pointer focus-ring",
            card.isActive
              ? "border-primary/50 bg-primary-soft/50"
              : "border-border bg-surface hover:border-border-strong"
          )}
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-xs font-medium text-secondary-foreground truncate">
              {card.label}
            </span>
            <Icon
              icon={card.icon}
              size="xs"
              className={
                card.isActive ? "text-primary" : "text-muted-foreground"
              }
            />
          </div>
          <p className="mt-1.5 flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-semibold text-foreground tabular-nums">
              {card.count}
            </span>
            <span className="hidden sm:inline text-xs text-muted-foreground">
              laporan
            </span>
          </p>
        </button>
      ))}
    </div>
  );
}

function GovernancePaginationControls({
  currentPage,
  totalPages,
  startItem,
  endItem,
  totalItems,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  startItem: number;
  endItem: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}) {
  if (totalItems === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border-subtle">
      <p className="text-xs text-muted-foreground">
        Menampilkan {startItem}–{endItem} dari {totalItems} laporan
      </p>
      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            leftIcon={<Icon icon={ChevronLeft} size="xs" />}
          >
            Sebelumnya
          </Button>
          <span className="text-xs text-secondary-foreground px-2 tabular-nums">
            Hal. {currentPage} / {totalPages}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            rightIcon={<Icon icon={ChevronRight} size="xs" />}
          >
            Berikutnya
          </Button>
        </div>
      )}
    </div>
  );
}

function GovernanceListSection({
  reports,
  enableStatusGrouping,
  onSelect,
}: {
  reports: ReportDTO[];
  enableStatusGrouping: boolean;
  onSelect: (report: ReportDTO) => void;
}) {
  const inProgressReports = reports.filter((r) => r.status !== "APPROVED");
  const approvedReports = reports.filter((r) => r.status === "APPROVED");
  const showGroupHeaders =
    enableStatusGrouping &&
    inProgressReports.length > 0 &&
    approvedReports.length > 0;

  if (!showGroupHeaders) {
    return <GovernanceReportTable reports={reports} onSelect={onSelect} />;
  }

  return (
    <div className="space-y-6">
      <section className="space-y-2.5" aria-label="Perlu tindakan dan dalam proses">
        <h2 className="text-xs font-semibold text-secondary-foreground">
          Perlu tindakan & dalam proses
        </h2>
        <GovernanceReportTable
          reports={inProgressReports}
          onSelect={onSelect}
        />
      </section>

      <section className="space-y-2.5" aria-label="Disetujui resmi">
        <h2 className="text-xs font-semibold text-secondary-foreground">
          Disetujui resmi
        </h2>
        <GovernanceReportTable reports={approvedReports} onSelect={onSelect} />
      </section>
    </div>
  );
}

function useGovernanceWorkspaceActions({
  editingReport,
  decisionDialog,
  generatedReportIds,
  pending,
  setPending,
  setFeedback,
  setCreateOpen,
  setEditingReport,
  setDecisionDialog,
  setSelectedReportId,
  setGeneratedReportIds,
  withTierCGuard,
  refresh,
}: {
  editingReport: ReportDTO | null;
  decisionDialog: DecisionDialogState | null;
  generatedReportIds: Record<string, boolean>;
  pending: boolean;
  setPending: React.Dispatch<React.SetStateAction<boolean>>;
  setFeedback: React.Dispatch<React.SetStateAction<FeedbackState | null>>;
  setCreateOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setEditingReport: React.Dispatch<React.SetStateAction<ReportDTO | null>>;
  setDecisionDialog: React.Dispatch<
    React.SetStateAction<DecisionDialogState | null>
  >;
  setSelectedReportId: React.Dispatch<React.SetStateAction<string | null>>;
  setGeneratedReportIds: React.Dispatch<
    React.SetStateAction<Record<string, boolean>>
  >;
  withTierCGuard: <T>(action: () => Promise<T>) => Promise<T | undefined>;
  refresh: () => void;
}) {
  const handleSaveReport = React.useCallback(
    async (values: CreateReportFormValues): Promise<boolean> => {
      if (pending) return false;
      const succeeded = await withTierCGuard(async () => {
        setPending(true);
        setFeedback(null);
        try {
          const classification =
            values.reportType === "STAKEHOLDER" ? "STAKEHOLDER" : "INTERNAL";
          const res = editingReport
            ? await updateGovernanceReportDraftAction({
                reportId: editingReport.id,
                title: values.title,
                reportType: values.reportType,
                period: values.period,
                periodStart: values.periodStart ?? null,
                periodEnd: values.periodEnd ?? null,
                summary: values.summary,
                classification,
              })
            : await createGovernanceReportAction({
                title: values.title,
                reportType: values.reportType,
                period: values.period,
                periodStart: values.periodStart ?? null,
                periodEnd: values.periodEnd ?? null,
                summary: values.summary,
                classification,
              });
          if (!res.success) {
            setFeedback({ tone: "danger", message: res.error.message });
            return false;
          }
          setCreateOpen(false);
          setEditingReport(null);
          setFeedback({
            tone: "success",
            message: editingReport
              ? "Perubahan draft laporan berhasil disimpan dan dicatat dalam riwayat keputusan."
              : "Draft laporan pelayanan berhasil disimpan dan dicatat dalam riwayat keputusan.",
          });
          refresh();
          return true;
        } finally {
          setPending(false);
        }
      });
      return Boolean(succeeded);
    },
    [
      editingReport,
      pending,
      refresh,
      setCreateOpen,
      setEditingReport,
      setFeedback,
      setPending,
      withTierCGuard,
    ]
  );

  const handleArchiveDraft = React.useCallback(
    async (report: ReportDTO) => {
      if (pending) return;
      await withTierCGuard(async () => {
        setPending(true);
        setFeedback(null);
        try {
          const res = await archiveGovernanceReportDraftAction({
            reportId: report.id,
          });
          if (!res.success) {
            setFeedback({ tone: "danger", message: res.error.message });
            return;
          }
          setSelectedReportId((prev) => (prev === report.id ? null : prev));
          setFeedback({
            tone: "success",
            message: `Draft laporan "${report.title}" berhasil diarsipkan.`,
          });
          refresh();
        } finally {
          setPending(false);
        }
      });
    },
    [pending, refresh, setFeedback, setPending, setSelectedReportId, withTierCGuard]
  );

  const handleConfirmDecision = React.useCallback(
    async (values: TransitionDecisionFormValues) => {
      if (!decisionDialog || pending) return;
      const currentDecision = decisionDialog;
      await withTierCGuard(async () => {
        setPending(true);
        setFeedback(null);
        try {
          const res = await transitionGovernanceReportStatusAction({
            reportId: currentDecision.report.id,
            targetStatus: currentDecision.targetStatus,
            comment: values.comment?.trim() || null,
          });
          if (!res.success) {
            setFeedback({ tone: "danger", message: res.error.message });
            return;
          }
          setDecisionDialog(null);
          setFeedback({
            tone: "success",
            message: `Keputusan tata kelola berhasil disimpan. Status laporan kini: "${REPORT_STATUS_META[res.data.newStatus].label}".`,
          });
          refresh();
        } finally {
          setPending(false);
        }
      });
    },
    [
      decisionDialog,
      pending,
      refresh,
      setDecisionDialog,
      setFeedback,
      setPending,
      withTierCGuard,
    ]
  );

  const handleGeneratePublication = React.useCallback(
    async (reportId: string) => {
      if (pending || generatedReportIds[reportId]) return;
      await withTierCGuard(async () => {
        setPending(true);
        setFeedback(null);
        try {
          const res = await generatePublicationFromReportAction(reportId);
          if (!res.success) {
            setFeedback({ tone: "danger", message: res.error.message });
            return;
          }
          setGeneratedReportIds((prev) => ({ ...prev, [reportId]: true }));
          setFeedback({
            tone: "success",
            message: `Draft ringkasan publikasi "${res.data.title}" berhasil dibuat di modul Publikasi.`,
          });
          refresh();
        } finally {
          setPending(false);
        }
      });
    },
    [
      generatedReportIds,
      pending,
      refresh,
      setFeedback,
      setGeneratedReportIds,
      setPending,
      withTierCGuard,
    ]
  );

  return {
    handleSaveReport,
    handleArchiveDraft,
    handleConfirmDecision,
    handleGeneratePublication,
  };
}

function GovernanceOfflineBanner() {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-control border border-warning/40 bg-warning-soft px-4 py-3 text-xs text-foreground"
    >
      <Icon icon={CloudOff} size="sm" className="text-warning shrink-0 mt-0.5" />
      <div className="space-y-0.5">
        <p className="font-semibold">
          Mode baca tata kelola (Memerlukan koneksi internet untuk keputusan)
        </p>
        <p className="text-secondary-foreground">
          Modul Tata Kelola & Persetujuan Laporan bersifat online-only (Tier C).
          Tombol pengajuan dan persetujuan dinonaktifkan sementara hingga
          koneksi kembali agar setiap keputusan langsung tercatat dalam jejak
          audit server.
        </p>
      </div>
    </div>
  );
}

function GovernanceModals({
  selectedReport,
  setSelectedReportId,
  createOpen,
  setCreateOpen,
  editingReport,
  setEditingReport,
  decisionDialog,
  setDecisionDialog,
  metrics,
  academicYears,
  currentUserId,
  canCreate,
  canReview,
  canApprove,
  canCreatePublication,
  isOffline,
  pending,
  generatedReportIds,
  onEditDraft,
  onArchiveDraft,
  onOpenDecision,
  onGeneratePublication,
  onSaveReport,
  onConfirmDecision,
}: {
  selectedReport: ReportDTO | null;
  setSelectedReportId: React.Dispatch<React.SetStateAction<string | null>>;
  createOpen: boolean;
  setCreateOpen: React.Dispatch<React.SetStateAction<boolean>>;
  editingReport: ReportDTO | null;
  setEditingReport: React.Dispatch<React.SetStateAction<ReportDTO | null>>;
  decisionDialog: DecisionDialogState | null;
  setDecisionDialog: React.Dispatch<
    React.SetStateAction<DecisionDialogState | null>
  >;
  metrics: ReportAggregateMetricsDTO;
  academicYears: PeriodAcademicYearOption[];
  currentUserId: string;
  canCreate: boolean;
  canReview: boolean;
  canApprove: boolean;
  canCreatePublication: boolean;
  isOffline: boolean;
  pending: boolean;
  generatedReportIds: Record<string, boolean>;
  onEditDraft: (report: ReportDTO) => void;
  onArchiveDraft: (report: ReportDTO) => void;
  onOpenDecision: (
    report: ReportDTO,
    targetStatus: ReportStatus,
    actionTitle: string
  ) => void;
  onGeneratePublication: (reportId: string) => void;
  onSaveReport: (values: CreateReportFormValues) => Promise<boolean>;
  onConfirmDecision: (values: TransitionDecisionFormValues) => Promise<void>;
}) {
  return (
    <>
      <GovernanceDetailSheet
        report={selectedReport}
        open={Boolean(selectedReport)}
        onOpenChange={(open) => {
          if (!open) setSelectedReportId(null);
        }}
        currentUserId={currentUserId}
        canCreate={canCreate}
        canReview={canReview}
        canApprove={canApprove}
        canCreatePublication={canCreatePublication}
        isOffline={isOffline}
        pending={pending}
        hasGeneratedPublication={
          selectedReport ? Boolean(generatedReportIds[selectedReport.id]) : false
        }
        onEditDraft={onEditDraft}
        onArchiveDraft={onArchiveDraft}
        onOpenDecision={onOpenDecision}
        onGeneratePublication={onGeneratePublication}
      />

      {createOpen && (
        <GovernanceCreateDialog
          key={editingReport?.id ?? "new-report"}
          open={createOpen}
          onOpenChange={(open) => {
            setCreateOpen(open);
            if (!open) setEditingReport(null);
          }}
          editingReport={editingReport}
          metrics={metrics}
          academicYears={academicYears}
          onSubmit={onSaveReport}
          pending={pending}
        />
      )}

      {Boolean(decisionDialog) && (
        <GovernanceTransitionDialog
          open={Boolean(decisionDialog)}
          onOpenChange={(open) => {
            if (!open) setDecisionDialog(null);
          }}
          reportTitle={decisionDialog?.report.title}
          reportPeriod={decisionDialog?.report.period}
          targetStatus={decisionDialog?.targetStatus}
          actionTitle={decisionDialog?.actionTitle}
          onConfirm={onConfirmDecision}
          pending={pending}
        />
      )}
    </>
  );
}

function GovernanceEmptyOrList({
  reports,
  paginatedReports,
  enableStatusGrouping,
  currentPage,
  totalPages,
  startItem,
  endItem,
  canCreate,
  isOffline,
  onCreate,
  onSelect,
  onPageChange,
}: {
  reports: ReportDTO[];
  paginatedReports: ReportDTO[];
  enableStatusGrouping: boolean;
  currentPage: number;
  totalPages: number;
  startItem: number;
  endItem: number;
  canCreate: boolean;
  isOffline: boolean;
  onCreate: () => void;
  onSelect: (report: ReportDTO) => void;
  onPageChange: (page: number) => void;
}) {
  if (reports.length === 0) {
    return (
      <EmptyState
        icon={FileCheck2}
        title="Belum ada dokumen laporan."
        description="Susun laporan berkala kegiatan belajar, kehadiran, atau perkembangan peserta untuk diajukan ke alur peninjauan dan persetujuan."
        action={
          canCreate ? (
            <Button
              type="button"
              variant="primary"
              disabled={isOffline}
              onClick={onCreate}
            >
              Susun laporan baru
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Menampilkan {startItem}–{endItem} dari {reports.length} laporan
      </p>
      <GovernanceListSection
        reports={paginatedReports}
        enableStatusGrouping={enableStatusGrouping}
        onSelect={onSelect}
      />
      <GovernancePaginationControls
        currentPage={currentPage}
        totalPages={totalPages}
        startItem={startItem}
        endItem={endItem}
        totalItems={reports.length}
        onPageChange={onPageChange}
      />
    </div>
  );
}

export function GovernanceWorkspaceClient({
  reports,
  summary,
  metrics,
  academicYears = [],
  initialSearch,
  initialStatus,
  initialType,
  initialSort = "UPDATED_DESC",
  initialPage = 1,
  currentUserId,
  canCreate,
  canReview,
  canApprove,
  canCreatePublication,
}: GovernanceWorkspaceClientProps) {
  const { updateQuery: updateUrl, pathname, router } = useUrlQueryParams();
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editingReport, setEditingReport] = React.useState<ReportDTO | null>(null);
  const [selectedReportId, setSelectedReportId] = React.useState<string | null>(null);
  const [generatedReportIds, setGeneratedReportIds] = React.useState<Record<string, boolean>>({});
  const [pending, setPending] = React.useState(false);
  const [decisionDialog, setDecisionDialog] = React.useState<DecisionDialogState | null>(null);
  const [feedback, setFeedback] = React.useState<FeedbackState | null>(null);

  const { isOnline, withTierCGuard } = useTierCGuard(
    "Tata Kelola & Persetujuan Laporan",
    (message) => setFeedback({ tone: "warning", message })
  );
  const isOffline = !isOnline;

  const resolvedSummary: GovernanceWorkspaceSummaryDTO = summary ?? {
    totalCount: reports.length,
    inProgressCount: reports.filter((r) => r.status !== "APPROVED").length,
    approvedCount: reports.filter((r) => r.status === "APPROVED").length,
  };

  const selectedReport = React.useMemo(
    () => reports.find((r) => r.id === selectedReportId) ?? null,
    [reports, selectedReportId]
  );

  const totalPages = Math.max(1, Math.ceil(reports.length / REPORTS_PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, initialPage), totalPages);
  const pageStartIndex = (currentPage - 1) * REPORTS_PAGE_SIZE;
  const paginatedReports = React.useMemo(
    () => reports.slice(pageStartIndex, pageStartIndex + REPORTS_PAGE_SIZE),
    [reports, pageStartIndex]
  );
  const startItem = reports.length === 0 ? 0 : pageStartIndex + 1;
  const endItem = Math.min(pageStartIndex + REPORTS_PAGE_SIZE, reports.length);

  const handleResetFilters = React.useCallback(() => {
    router.push(pathname);
  }, [pathname, router]);

  const handleFilterUpdate = React.useCallback(
    (updates: QueryParamUpdates) => {
      updateUrl({ ...updates, page: null });
    },
    [updateUrl]
  );

  const handlePageChange = React.useCallback(
    (nextPage: number) => {
      updateUrl({ page: nextPage <= 1 ? null : String(nextPage) });
    },
    [updateUrl]
  );

  const handleOpenCreateDialog = React.useCallback(() => {
    setEditingReport(null);
    setCreateOpen(true);
  }, []);

  const handleOpenEditDialog = React.useCallback((report: ReportDTO) => {
    setEditingReport(report);
    setCreateOpen(true);
  }, []);

  const handleOpenDecision = React.useCallback(
    (
      targetReport: ReportDTO,
      targetStatus: ReportStatus,
      actionTitle: string
    ) => {
      setDecisionDialog({ report: targetReport, targetStatus, actionTitle });
    },
    []
  );

  const {
    handleSaveReport,
    handleArchiveDraft,
    handleConfirmDecision,
    handleGeneratePublication,
  } = useGovernanceWorkspaceActions({
    editingReport,
    decisionDialog,
    generatedReportIds,
    pending,
    setPending,
    setFeedback,
    setCreateOpen,
    setEditingReport,
    setDecisionDialog,
    setSelectedReportId,
    setGeneratedReportIds,
    withTierCGuard,
    refresh: () => router.refresh(),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Laporan"
        description="Kelola penyusunan, validasi berjenjang, dan pengesahan resmi laporan pelayanan."
        primaryAction={
          canCreate ? (
            <Button
              type="button"
              variant="primary"
              disabled={isOffline}
              onClick={handleOpenCreateDialog}
              leftIcon={<Icon icon={Plus} size="sm" />}
            >
              Susun laporan baru
            </Button>
          ) : undefined
        }
      />

      {isOffline && <GovernanceOfflineBanner />}

      <GovernanceSummaryCards
        summary={resolvedSummary}
        activeStatus={initialStatus}
        onSelectStatus={(status) =>
          handleFilterUpdate({ status: status === "ALL" ? null : status })
        }
      />

      {feedback && feedback.tone !== "success" && (
        <FeedbackBanner
          tone={feedback.tone}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {feedback && feedback.tone === "success" && (
        <FloatingFeedbackToast
          tone="success"
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <GovernanceFilterBar
        initialSearch={initialSearch}
        initialStatus={initialStatus}
        initialType={initialType}
        initialSort={initialSort}
        onUpdateQuery={handleFilterUpdate}
        onResetAll={handleResetFilters}
      />

      <GovernanceEmptyOrList
        reports={reports}
        paginatedReports={paginatedReports}
        enableStatusGrouping={initialSort === "PRIORITY"}
        currentPage={currentPage}
        totalPages={totalPages}
        startItem={startItem}
        endItem={endItem}
        canCreate={canCreate}
        isOffline={isOffline}
        onCreate={handleOpenCreateDialog}
        onSelect={(target) => setSelectedReportId(target.id)}
        onPageChange={handlePageChange}
      />

      <GovernanceModals
        selectedReport={selectedReport}
        setSelectedReportId={setSelectedReportId}
        createOpen={createOpen}
        setCreateOpen={setCreateOpen}
        editingReport={editingReport}
        setEditingReport={setEditingReport}
        decisionDialog={decisionDialog}
        setDecisionDialog={setDecisionDialog}
        metrics={metrics}
        academicYears={academicYears}
        currentUserId={currentUserId}
        canCreate={canCreate}
        canReview={canReview}
        canApprove={canApprove}
        canCreatePublication={canCreatePublication}
        isOffline={isOffline}
        pending={pending}
        generatedReportIds={generatedReportIds}
        onEditDraft={handleOpenEditDialog}
        onArchiveDraft={(target) => void handleArchiveDraft(target)}
        onOpenDecision={handleOpenDecision}
        onGeneratePublication={handleGeneratePublication}
        onSaveReport={handleSaveReport}
        onConfirmDecision={handleConfirmDecision}
      />
    </div>
  );
}
