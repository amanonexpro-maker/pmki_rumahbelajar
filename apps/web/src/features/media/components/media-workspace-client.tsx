"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { CheckCircle2, Clock, Images } from "lucide-react";
import { EmptyState } from "@/components/compositions";
import {
  FeedbackBanner,
  FloatingFeedbackToast,
  PageHeader,
} from "@/components/patterns";
import { Button, Icon } from "@/components/ui";
import { ICON_MAP } from "@/config/icons";
import { useTierCGuard } from "@/hooks/use-tier-c-guard";
import { useUrlQueryParams } from "@/hooks/use-url-query-params";
import {
  archiveMediaAssetAction,
  reviewMediaAssetPrivacyAction,
} from "../actions/media-actions";
import { useMediaSerialReview } from "../hooks/use-media-serial-review";
import type {
  MediaAssetDTO,
  MediaStudentOptionDTO,
  MediaWorkspaceSummaryDTO,
} from "../types/media-types";
import type { MediaReviewFormValues } from "../validators/media-validator";
import { MediaCard } from "./media-card";
import { MediaDetailSheet } from "./media-detail-sheet";
import { MediaFilterBar } from "./media-filter-bar";

const MEDIA_PAGE_SIZE = 12;

const DialogLoadingSkeleton = () => (
  <div
    role="status"
    aria-label="Memuat dialog..."
    className="fixed inset-0 z-50 flex items-center justify-center bg-background/50 backdrop-blur-xs p-4"
  >
    <div className="h-64 w-full max-w-lg animate-pulse rounded-card bg-surface border border-border" />
  </div>
);

const MediaUploadDialog = dynamic(
  () => import("./media-upload-dialog").then((mod) => mod.MediaUploadDialog),
  { ssr: false, loading: DialogLoadingSkeleton }
);

const MediaReviewDialog = dynamic(
  () => import("./media-review-dialog").then((mod) => mod.MediaReviewDialog),
  { ssr: false, loading: DialogLoadingSkeleton }
);

export interface MediaWorkspaceClientProps {
  assets: MediaAssetDTO[];
  summary?: MediaWorkspaceSummaryDTO;
  studentOptions?: MediaStudentOptionDTO[];
  initialSearch: string;
  initialCategory: string;
  initialEligibility: string;
  initialPage?: number;
  currentUserId: string;
  canCreate: boolean;
  canReview: boolean;
  resetHref?: string;
}

function MediaSummaryCards({
  summary,
  initialEligibility,
  onSelectEligibility,
}: {
  summary: MediaWorkspaceSummaryDTO;
  initialEligibility: string;
  onSelectEligibility: (eligibility: string) => void;
}) {
  const cards = [
    {
      id: "ALL",
      label: "Semua",
      count: summary.totalCount,
      unit: "berkas",
      icon: Images,
      active: initialEligibility === "ALL",
      warningAccent: false,
    },
    {
      id: "UNREVIEWED",
      label: "Menunggu tinjauan",
      count: summary.unreviewedCount,
      unit: "berkas",
      icon: Clock,
      active: initialEligibility === "UNREVIEWED",
      warningAccent: summary.unreviewedCount > 0,
    },
    {
      id: "PUBLIC",
      label: "Layak publik",
      count: summary.eligibleCount,
      unit: "berkas",
      icon: CheckCircle2,
      active: initialEligibility === "PUBLIC",
      warningAccent: false,
    },
  ];

  return (
    <section
      aria-label="Ringkasan dan filter cepat dokumentasi"
      className="grid grid-cols-3 gap-2 sm:gap-3"
    >
      {cards.map((card) => (
        <button
          key={card.id}
          type="button"
          aria-pressed={card.active}
          onClick={() => onSelectEligibility(card.id)}
          className={
            card.active
              ? "rounded-control border border-primary bg-primary-soft/45 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition-colors cursor-pointer focus-ring"
              : "rounded-control border border-border bg-surface px-3 py-2.5 sm:px-4 sm:py-3 text-left hover:border-border-strong hover:bg-surface-subtle/50 transition-colors cursor-pointer focus-ring"
          }
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] sm:text-xs font-medium text-muted-foreground truncate">
              {card.label}
            </span>
            <Icon
              icon={card.icon}
              size="xs"
              className={
                card.warningAccent
                  ? "text-warning shrink-0"
                  : card.active
                    ? "text-primary shrink-0"
                    : "text-muted-foreground shrink-0"
              }
            />
          </div>
          <p className="mt-1 flex items-baseline gap-1.5">
            <span
              className={
                card.warningAccent
                  ? "text-xl sm:text-2xl font-bold tabular-nums text-warning"
                  : "text-xl sm:text-2xl font-bold tabular-nums text-foreground"
              }
            >
              {card.count}
            </span>
            <span className="hidden sm:inline text-xs text-muted-foreground truncate">
              {card.unit}
            </span>
          </p>
        </button>
      ))}
    </section>
  );
}

function useMediaWorkspaceActions({
  router,
  setReviewingAsset,
  setReviewPending,
  setFeedback,
  withTierCGuard,
}: {
  router: ReturnType<typeof useUrlQueryParams>["router"];
  setReviewingAsset: React.Dispatch<React.SetStateAction<MediaAssetDTO | null>>;
  setReviewPending: React.Dispatch<React.SetStateAction<boolean>>;
  setFeedback: React.Dispatch<
    React.SetStateAction<{
      tone: "success" | "danger" | "warning";
      message: string;
    } | null>
  >;
  withTierCGuard: ReturnType<typeof useTierCGuard>["withTierCGuard"];
}) {
  const handleReviewSubmit = React.useCallback(
    async (asset: MediaAssetDTO, values: MediaReviewFormValues) => {
      await withTierCGuard(async () => {
        setReviewPending(true);
        setFeedback(null);
        try {
          const res = await reviewMediaAssetPrivacyAction({
            mediaId: asset.id,
            publicScope: values.publicScope,
            eligibleForPublic: values.publicScope !== "INTERNAL",
            title: values.title,
            description: values.description?.trim() || null,
            category: values.category,
            capturedDate: values.capturedDate || null,
            reviewNotes: values.reviewNotes?.trim() || null,
            subjectStudentIds: values.subjectStudentIds,
          });
          if (!res.success) {
            setFeedback({ tone: "danger", message: res.error.message });
            return;
          }
          setReviewingAsset(null);
          setFeedback({
            tone: "success",
            message:
              "Keputusan tinjauan privasi dokumentasi berhasil disimpan dan dicatat dalam jejak audit.",
          });
          router.refresh();
        } finally {
          setReviewPending(false);
        }
      });
    },
    [router, setFeedback, setReviewPending, setReviewingAsset, withTierCGuard]
  );

  const handleArchiveAsset = React.useCallback(
    async (asset: MediaAssetDTO) => {
      await withTierCGuard(async () => {
        setReviewPending(true);
        setFeedback(null);
        try {
          const res = await archiveMediaAssetAction({ mediaId: asset.id });
          if (!res.success) {
            setFeedback({ tone: "danger", message: res.error.message });
            return;
          }
          setReviewingAsset(null);
          setFeedback({
            tone: "success",
            message: `Dokumentasi "${asset.title}" berhasil diarsipkan.`,
          });
          router.refresh();
        } finally {
          setReviewPending(false);
        }
      });
    },
    [router, setFeedback, setReviewPending, setReviewingAsset, withTierCGuard]
  );

  return { handleReviewSubmit, handleArchiveAsset };
}

function MediaPaginationControls({
  safePage,
  totalPages,
  onPageChange,
}: {
  safePage: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 pt-2 border-t border-border-subtle">
      <span className="text-xs text-muted-foreground">
        Halaman {safePage} dari {totalPages}
      </span>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
        >
          Sebelumnya
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
        >
          Berikutnya
        </Button>
      </div>
    </div>
  );
}

function MediaWorkspaceDialogs({
  uploadOpen,
  setUploadOpen,
  previewingAsset,
  setPreviewingAsset,
  reviewingAsset,
  setReviewingAsset,
  studentOptions,
  currentUserId,
  canCreate,
  canReview,
  reviewPending,
  onUploadSuccess,
  onArchive,
  onReviewSubmit,
}: {
  uploadOpen: boolean;
  setUploadOpen: (open: boolean) => void;
  previewingAsset: MediaAssetDTO | null;
  setPreviewingAsset: (asset: MediaAssetDTO | null) => void;
  reviewingAsset: MediaAssetDTO | null;
  setReviewingAsset: (asset: MediaAssetDTO | null) => void;
  studentOptions: MediaStudentOptionDTO[];
  currentUserId: string;
  canCreate: boolean;
  canReview: boolean;
  reviewPending: boolean;
  onUploadSuccess: () => void;
  onArchive: (asset: MediaAssetDTO) => Promise<void>;
  onReviewSubmit: (
    asset: MediaAssetDTO,
    values: MediaReviewFormValues
  ) => Promise<void>;
}) {
  return (
    <>
      <MediaDetailSheet
        asset={previewingAsset}
        studentOptions={studentOptions}
        currentUserId={currentUserId}
        canCreate={canCreate}
        canReview={canReview}
        pending={reviewPending}
        onClose={() => setPreviewingAsset(null)}
        onStartReview={(target) => setReviewingAsset(target)}
        onArchive={onArchive}
      />

      {uploadOpen && (
        <MediaUploadDialog
          open={uploadOpen}
          onOpenChange={setUploadOpen}
          studentOptions={studentOptions}
          onSuccess={onUploadSuccess}
        />
      )}

      {Boolean(reviewingAsset) && (
        <MediaReviewDialog
          key={reviewingAsset?.id ?? "review"}
          open={Boolean(reviewingAsset)}
          onOpenChange={(open) => {
            if (!open) setReviewingAsset(null);
          }}
          asset={reviewingAsset}
          studentOptions={studentOptions}
          pending={reviewPending}
          onArchive={onArchive}
          onSubmit={async (values) => {
            if (!reviewingAsset || reviewPending) return;
            await onReviewSubmit(reviewingAsset, values);
          }}
        />
      )}
    </>
  );
}

function resolveMediaSummary(
  summary: MediaWorkspaceSummaryDTO | undefined,
  assets: MediaAssetDTO[]
): MediaWorkspaceSummaryDTO {
  return (
    summary ?? {
      totalCount: assets.length,
      unreviewedCount: assets.filter((a) => !a.privacyReviewed).length,
      eligibleCount: assets.filter(
        (a) => a.privacyReviewed && a.eligibleForPublic
      ).length,
    }
  );
}

function MediaGridSection({
  paginatedAssets,
  focusedAssetId,
  currentUserId,
  canCreate,
  canReview,
  inlineErrors,
  reviewPending,
  safePage,
  totalPages,
  onFocus,
  onPreview,
  onQuickApprove,
  onReview,
  onArchive,
  onPageChange,
}: {
  paginatedAssets: MediaAssetDTO[];
  focusedAssetId: string | null;
  currentUserId: string;
  canCreate: boolean;
  canReview: boolean;
  inlineErrors: Record<string, string>;
  reviewPending: boolean;
  safePage: number;
  totalPages: number;
  onFocus: (id: string) => void;
  onPreview: (asset: MediaAssetDTO) => void;
  onQuickApprove: (asset: MediaAssetDTO) => void;
  onReview: (asset: MediaAssetDTO) => void;
  onArchive: (asset: MediaAssetDTO) => void;
  onPageChange: (nextPage: number) => void;
}) {
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {paginatedAssets.map((asset, idx) => (
          <MediaCard
            key={asset.id}
            asset={asset}
            isFocused={focusedAssetId === asset.id}
            isOwnUpload={asset.uploadedBy === currentUserId}
            canCreate={canCreate}
            canReview={canReview}
            cardError={inlineErrors[asset.id]}
            reviewPending={reviewPending}
            priority={idx < 2}
            onFocus={onFocus}
            onPreview={onPreview}
            onQuickApprove={onQuickApprove}
            onReview={onReview}
            onArchive={onArchive}
          />
        ))}
      </div>

      <MediaPaginationControls
        safePage={safePage}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </>
  );
}

export function MediaWorkspaceClient({
  assets,
  summary,
  studentOptions = [],
  initialSearch,
  initialCategory,
  initialEligibility,
  initialPage = 1,
  currentUserId,
  canCreate,
  canReview,
  resetHref,
}: MediaWorkspaceClientProps) {
  const { updateQuery: updateUrl, pathname, router } = useUrlQueryParams();

  const [uploadOpen, setUploadOpen] = React.useState(false);
  const [previewingAsset, setPreviewingAsset] =
    React.useState<MediaAssetDTO | null>(null);
  const [reviewingAsset, setReviewingAsset] =
    React.useState<MediaAssetDTO | null>(null);
  const [reviewPending, setReviewPending] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    tone: "success" | "danger" | "warning";
    message: string;
  } | null>(null);

  const { checkOnline, withTierCGuard } = useTierCGuard(
    "Dokumentasi",
    (message) => setFeedback({ tone: "warning", message })
  );

  const handleEscapeModal = React.useCallback(() => {
    if (reviewingAsset) {
      setReviewingAsset(null);
      return true;
    }
    if (uploadOpen) {
      setUploadOpen(false);
      return true;
    }
    return false;
  }, [reviewingAsset, uploadOpen]);

  const handleRefresh = React.useCallback(() => router.refresh(), [router]);
  const handleResetFilters = React.useCallback(
    () => router.push(resetHref ?? pathname),
    [pathname, resetHref, router]
  );

  const {
    focusedAssetId,
    setFocusedAssetId,
    inlineErrors,
    effectiveAssets,
    handleQuickApprove,
  } = useMediaSerialReview({
    assets,
    currentUserId,
    canReview,
    reviewPending,
    setReviewPending,
    isModalOpen: Boolean(reviewingAsset) || uploadOpen,
    onEscapeModal: handleEscapeModal,
    checkOnline,
    onSuccess: handleRefresh,
  });

  const { handleReviewSubmit, handleArchiveAsset } = useMediaWorkspaceActions({
    router,
    setReviewingAsset,
    setReviewPending,
    setFeedback,
    withTierCGuard,
  });

  const totalPages = Math.max(
    1,
    Math.ceil(effectiveAssets.length / MEDIA_PAGE_SIZE)
  );
  const safePage = Math.min(Math.max(1, initialPage), totalPages);
  const startIdx = (safePage - 1) * MEDIA_PAGE_SIZE;
  const paginatedAssets = effectiveAssets.slice(
    startIdx,
    startIdx + MEDIA_PAGE_SIZE
  );

  const resolvedSummary = resolveMediaSummary(summary, effectiveAssets);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dokumentasi"
        description="Kelola dokumentasi foto kegiatan Rumah Belajar pada penyimpanan privat. Dokumentasi wajib lolos tinjauan privasi oleh peninjau lain sebelum layak tampil di publik."
        primaryAction={
          canCreate ? (
            <Button
              type="button"
              variant="primary"
              onClick={() => setUploadOpen(true)}
              leftIcon={<Icon icon={ICON_MAP.plus} size="sm" />}
            >
              Unggah dokumentasi
            </Button>
          ) : undefined
        }
      />

      <MediaSummaryCards
        summary={resolvedSummary}
        initialEligibility={initialEligibility}
        onSelectEligibility={(next) =>
          updateUrl({ eligibility: next, page: null })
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

      <MediaFilterBar
        initialSearch={initialSearch}
        initialCategory={initialCategory}
        initialEligibility={initialEligibility}
        onUpdateQuery={(next) => updateUrl({ ...next, page: null })}
        onResetAll={handleResetFilters}
      />

      {effectiveAssets.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Menampilkan {startIdx + 1}–
          {Math.min(startIdx + MEDIA_PAGE_SIZE, effectiveAssets.length)} dari{" "}
          {effectiveAssets.length} berkas
        </p>
      )}

      {effectiveAssets.length === 0 ? (
        <EmptyState
          icon={ICON_MAP.image}
          title="Belum ada dokumentasi."
          description="Unggah dokumentasi kegiatan belajar untuk ditinjau kelayakan privasinya."
          action={
            canCreate ? (
              <Button
                type="button"
                variant="primary"
                onClick={() => setUploadOpen(true)}
              >
                Unggah dokumentasi
              </Button>
            ) : undefined
          }
        />
      ) : (
        <MediaGridSection
          paginatedAssets={paginatedAssets}
          focusedAssetId={focusedAssetId}
          currentUserId={currentUserId}
          canCreate={canCreate}
          canReview={canReview}
          inlineErrors={inlineErrors}
          reviewPending={reviewPending}
          safePage={safePage}
          totalPages={totalPages}
          onFocus={setFocusedAssetId}
          onPreview={setPreviewingAsset}
          onQuickApprove={(target) => void handleQuickApprove(target)}
          onReview={setReviewingAsset}
          onArchive={(target) => void handleArchiveAsset(target)}
          onPageChange={(nextPage) => updateUrl({ page: String(nextPage) })}
        />
      )}

      <MediaWorkspaceDialogs
        uploadOpen={uploadOpen}
        setUploadOpen={setUploadOpen}
        previewingAsset={previewingAsset}
        setPreviewingAsset={setPreviewingAsset}
        reviewingAsset={reviewingAsset}
        setReviewingAsset={setReviewingAsset}
        studentOptions={studentOptions}
        currentUserId={currentUserId}
        canCreate={canCreate}
        canReview={canReview}
        reviewPending={reviewPending}
        onUploadSuccess={() => {
          setFeedback({
            tone: "success",
            message:
              "Dokumentasi berhasil disimpan di penyimpanan privat dan menunggu tinjauan privasi.",
          });
          router.refresh();
        }}
        onArchive={handleArchiveAsset}
        onReviewSubmit={handleReviewSubmit}
      />
    </div>
  );
}
