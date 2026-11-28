"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Clock, FileText, Globe } from "lucide-react";
import { EmptyState } from "@/components/compositions";
import {
  FeedbackBanner,
  FloatingFeedbackToast,
  PageHeader,
} from "@/components/patterns";
import { Button, Icon } from "@/components/ui";
import { ICON_MAP } from "@/config/icons";
import type { MediaAssetDTO } from "@/features/media";
import { useTierCGuard } from "@/hooks/use-tier-c-guard";
import { useUrlQueryParams } from "@/hooks/use-url-query-params";
import { SUCCESS_MESSAGES } from "@/lib/messages";
import { PUBLICATION_STATUS_META, type PublicationStatus } from "@/lib/status";
import {
  createPublicationDraftAction,
  transitionPublicationStatusAction,
  updatePublicationDraftAction,
} from "../actions/publishing-actions";
import type {
  PublicationDTO,
  PublishingWorkspaceSummaryDTO,
} from "../types/publishing-types";
import type { CreatePublicationFormValues } from "../validators/publishing-validator";
import { PublishingDetailSheet } from "./publishing-detail-sheet";
import { PublishingFilterBar } from "./publishing-filter-bar";
import { PublishingItemCard } from "./publishing-item-card";

const PUBLICATIONS_PAGE_SIZE = 10;

const DialogLoadingSkeleton = () => (
  <div
    role="status"
    aria-label="Memuat dialog..."
    className="fixed inset-0 z-50 flex items-center justify-center bg-background/50 backdrop-blur-xs p-4"
  >
    <div className="h-64 w-full max-w-2xl animate-pulse rounded-card bg-surface border border-border" />
  </div>
);

const PublishingCreateDialog = dynamic(
  () =>
    import("./publishing-create-dialog").then(
      (mod) => mod.PublishingCreateDialog
    ),
  { ssr: false, loading: DialogLoadingSkeleton }
);

export interface PublishingWorkspaceClientProps {
  publications: PublicationDTO[];
  summary?: PublishingWorkspaceSummaryDTO;
  eligibleMedia: MediaAssetDTO[];
  initialSearch: string;
  initialStatus: string;
  initialPage?: number;
  currentUserId: string;
  canCreate: boolean;
  canReview: boolean;
  canPublish: boolean;
  canArchive: boolean;
}

function PublishingSummaryCards({
  summary,
  initialStatus,
  onSelectStatus,
}: {
  summary: PublishingWorkspaceSummaryDTO;
  initialStatus: string;
  onSelectStatus: (status: string) => void;
}) {
  const cards = [
    {
      id: "ALL",
      label: "Semua",
      count: summary.totalCount,
      unit: "konten",
      icon: FileText,
      active: initialStatus === "ALL",
      warningAccent: false,
    },
    {
      id: "IN_REVIEW_OR_APPROVED",
      label: "Dalam proses",
      count: summary.reviewCount,
      unit: "konten",
      icon: Clock,
      active:
        initialStatus === "IN_REVIEW_OR_APPROVED" ||
        initialStatus === "PRIVACY_REVIEW" ||
        initialStatus === "APPROVED",
      warningAccent: summary.reviewCount > 0,
    },
    {
      id: "PUBLISHED",
      label: "Tayang",
      count: summary.publishedCount,
      unit: "konten",
      icon: Globe,
      active: initialStatus === "PUBLISHED",
      warningAccent: false,
    },
  ];

  return (
    <section
      aria-label="Ringkasan dan filter cepat publikasi"
      className="grid grid-cols-3 gap-2 sm:gap-3"
    >
      {cards.map((card) => (
        <button
          key={card.id}
          type="button"
          aria-pressed={card.active}
          onClick={() => onSelectStatus(card.id)}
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

function usePublishingActions({
  router,
  editingPublication,
  onDraftSaved,
}: {
  router: ReturnType<typeof useUrlQueryParams>["router"];
  editingPublication: PublicationDTO | null;
  onDraftSaved: () => void;
}) {
  const [pending, setPending] = React.useState(false);
  const [modalError, setModalError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    tone: "success" | "danger" | "warning";
    message: string;
  } | null>(null);

  const { withTierCGuard } = useTierCGuard("Publikasi", (message) =>
    setFeedback({ tone: "warning", message })
  );

  const handleSaveDraft = React.useCallback(
    async (values: CreatePublicationFormValues): Promise<boolean> => {
      if (pending) return false;

      const succeeded = await withTierCGuard(
        async () => {
          setPending(true);
          setModalError(null);
          setFeedback(null);

          try {
            const res = editingPublication
              ? await updatePublicationDraftAction({
                  publicationId: editingPublication.id,
                  title: values.title,
                  category: values.category,
                  excerpt: values.excerpt?.trim() || null,
                  content: values.content,
                  coverMediaId: values.coverMediaId || null,
                  eventDate:
                    values.category === "AGENDA"
                      ? values.eventDate?.trim() || null
                      : null,
                  eventLocation:
                    values.category === "AGENDA"
                      ? values.eventLocation?.trim() || null
                      : null,
                  attachments: values.attachments ?? [],
                })
              : await createPublicationDraftAction({
                  title: values.title,
                  category: values.category,
                  excerpt: values.excerpt?.trim() || null,
                  content: values.content,
                  coverMediaId: values.coverMediaId || null,
                  eventDate:
                    values.category === "AGENDA"
                      ? values.eventDate?.trim() || null
                      : null,
                  eventLocation:
                    values.category === "AGENDA"
                      ? values.eventLocation?.trim() || null
                      : null,
                  attachments: values.attachments ?? [],
                });

            if (!res.success) {
              setModalError(res.error.message);
              return false;
            }

            onDraftSaved();
            setModalError(null);
            setFeedback({
              tone: "success",
              message: editingPublication
                ? "Perubahan draft konten publikasi berhasil disimpan."
                : "Draft konten publikasi berhasil disimpan.",
            });
            router.refresh();
            return true;
          } finally {
            setPending(false);
          }
        },
        (msg) => setModalError(msg)
      );

      return Boolean(succeeded);
    },
    [editingPublication, onDraftSaved, pending, router, withTierCGuard]
  );

  const handleTransition = React.useCallback(
    async (
      publicationId: string,
      targetStatus: PublicationStatus,
      notes?: string,
      mediaPublicScope?: "PUBLICATION_ONLY" | "GALLERY_AND_PUBLICATION"
    ): Promise<boolean> => {
      if (pending) return false;

      const succeeded = await withTierCGuard(async () => {
        setPending(true);
        setFeedback(null);
        try {
          const res = await transitionPublicationStatusAction({
            publicationId,
            targetStatus,
            mediaPublicScope,
            notes: notes ?? null,
          });
          if (!res.success) {
            setFeedback({ tone: "danger", message: res.error.message });
            return false;
          }
          setFeedback({
            tone: "success",
            message:
              targetStatus === "PUBLISHED"
                ? SUCCESS_MESSAGES.publicationPublished
                : `Status konten berhasil diperbarui menjadi "${PUBLICATION_STATUS_META[targetStatus].label}".`,
          });
          router.refresh();
          return true;
        } finally {
          setPending(false);
        }
      });

      return Boolean(succeeded);
    },
    [pending, router, withTierCGuard]
  );

  return {
    pending,
    modalError,
    setModalError,
    feedback,
    setFeedback,
    handleSaveDraft,
    handleTransition,
  };
}

function PublishingPaginationControls({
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

function PublishingListSection({
  paginatedPublications,
  currentUserId,
  canCreate,
  canReview,
  canPublish,
  canArchive,
  pending,
  safePage,
  totalPages,
  onSelect,
  onEditDraft,
  onTransition,
  onPageChange,
}: {
  paginatedPublications: PublicationDTO[];
  currentUserId: string;
  canCreate: boolean;
  canReview: boolean;
  canPublish: boolean;
  canArchive: boolean;
  pending: boolean;
  safePage: number;
  totalPages: number;
  onSelect: (post: PublicationDTO) => void;
  onEditDraft: (post: PublicationDTO) => void;
  onTransition: (
    publicationId: string,
    targetStatus: PublicationStatus,
    notes?: string,
    mediaPublicScope?: "PUBLICATION_ONLY" | "GALLERY_AND_PUBLICATION"
  ) => void;
  onPageChange: (nextPage: number) => void;
}) {
  return (
    <>
      <div className="space-y-3">
        {paginatedPublications.map((post, idx) => {
          const prev = idx > 0 ? paginatedPublications[idx - 1] : null;
          const isPostPublished = post.status === "PUBLISHED";
          const isPrevPublished = prev?.status === "PUBLISHED";
          const showUnpublishedHeader = idx === 0 && !isPostPublished;
          const showPublishedHeader =
            isPostPublished && (idx === 0 || !isPrevPublished);

          return (
            <React.Fragment key={post.id}>
              {showUnpublishedHeader && (
                <p className="text-xs font-semibold text-secondary-foreground pt-1">
                  Belum tayang &amp; dalam proses editorial
                </p>
              )}
              {showPublishedHeader && (
                <p
                  className={
                    idx > 0
                      ? "text-xs font-semibold text-secondary-foreground pt-3 border-t border-border-subtle"
                      : "text-xs font-semibold text-secondary-foreground pt-1"
                  }
                >
                  Sudah tayang di publik
                </p>
              )}
              <PublishingItemCard
                publication={post}
                currentUserId={currentUserId}
                canCreate={canCreate}
                canReview={canReview}
                canPublish={canPublish}
                canArchive={canArchive}
                pending={pending}
                onSelect={onSelect}
                onEditDraft={onEditDraft}
                onTransition={onTransition}
              />
            </React.Fragment>
          );
        })}
      </div>

      <PublishingPaginationControls
        safePage={safePage}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </>
  );
}

export function PublishingWorkspaceClient({
  publications,
  summary,
  eligibleMedia,
  initialSearch,
  initialStatus,
  initialPage = 1,
  currentUserId,
  canCreate,
  canReview,
  canPublish,
  canArchive,
}: PublishingWorkspaceClientProps) {
  const { updateQuery: updateUrl, pathname, router } = useUrlQueryParams();

  const [createOpen, setCreateOpen] = React.useState(false);
  const [editingPublication, setEditingPublication] =
    React.useState<PublicationDTO | null>(null);
  const [selectedPublication, setSelectedPublication] =
    React.useState<PublicationDTO | null>(null);

  const handleDraftSaved = React.useCallback(() => {
    setCreateOpen(false);
    setEditingPublication(null);
  }, []);

  const {
    pending,
    modalError,
    setModalError,
    feedback,
    setFeedback,
    handleSaveDraft,
    handleTransition,
  } = usePublishingActions({
    router,
    editingPublication,
    onDraftSaved: handleDraftSaved,
  });

  const handleOpenCreateDialog = React.useCallback(() => {
    setEditingPublication(null);
    setModalError(null);
    setCreateOpen(true);
  }, [setModalError]);

  const handleOpenEditDialog = React.useCallback(
    (post: PublicationDTO) => {
      setEditingPublication(post);
      setModalError(null);
      setCreateOpen(true);
    },
    [setModalError]
  );

  const handleResetFilters = React.useCallback(
    () => router.push(pathname),
    [pathname, router]
  );

  const totalPages = Math.max(
    1,
    Math.ceil(publications.length / PUBLICATIONS_PAGE_SIZE)
  );
  const safePage = Math.min(Math.max(1, initialPage), totalPages);
  const startIdx = (safePage - 1) * PUBLICATIONS_PAGE_SIZE;
  const paginatedPublications = publications.slice(
    startIdx,
    startIdx + PUBLICATIONS_PAGE_SIZE
  );

  const resolvedSummary: PublishingWorkspaceSummaryDTO = summary ?? {
    totalCount: publications.length,
    reviewCount: publications.filter(
      (p) => p.status === "PRIVACY_REVIEW" || p.status === "APPROVED"
    ).length,
    publishedCount: publications.filter((p) => p.status === "PUBLISHED").length,
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Publikasi"
        description="Susun, tinjau privasi, dan tayangkan berita serta agenda kegiatan Rumah Belajar."
        primaryAction={
          canCreate ? (
            <Button
              type="button"
              variant="primary"
              onClick={handleOpenCreateDialog}
              leftIcon={<Icon icon={ICON_MAP.plus} size="sm" />}
            >
              Tambah draft konten
            </Button>
          ) : undefined
        }
      />

      <PublishingSummaryCards
        summary={resolvedSummary}
        initialStatus={initialStatus}
        onSelectStatus={(next) => updateUrl({ status: next, page: null })}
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

      <PublishingFilterBar
        initialSearch={initialSearch}
        initialStatus={initialStatus}
        onUpdateQuery={(next) => updateUrl({ ...next, page: null })}
        onResetAll={handleResetFilters}
      />

      {publications.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Menampilkan {startIdx + 1}–
          {Math.min(startIdx + PUBLICATIONS_PAGE_SIZE, publications.length)} dari{" "}
          {publications.length} konten
        </p>
      )}

      {publications.length === 0 ? (
        <EmptyState
          icon={ICON_MAP.kabar}
          title="Belum ada konten publikasi."
          description="Susun draft berita atau kegiatan Rumah Belajar untuk diajukan ke tahap tinjauan privasi."
          action={
            canCreate ? (
              <Button
                type="button"
                variant="primary"
                onClick={handleOpenCreateDialog}
              >
                Tambah draft konten
              </Button>
            ) : undefined
          }
        />
      ) : (
        <PublishingListSection
          paginatedPublications={paginatedPublications}
          currentUserId={currentUserId}
          canCreate={canCreate}
          canReview={canReview}
          canPublish={canPublish}
          canArchive={canArchive}
          pending={pending}
          safePage={safePage}
          totalPages={totalPages}
          onSelect={setSelectedPublication}
          onEditDraft={handleOpenEditDialog}
          onTransition={handleTransition}
          onPageChange={(nextPage) => updateUrl({ page: String(nextPage) })}
        />
      )}

      <PublishingDetailSheet
        publication={selectedPublication}
        currentUserId={currentUserId}
        canCreate={canCreate}
        canReview={canReview}
        canPublish={canPublish}
        canArchive={canArchive}
        pending={pending}
        onClose={() => setSelectedPublication(null)}
        onEditDraft={handleOpenEditDialog}
        onTransition={handleTransition}
      />

      {createOpen && (
        <PublishingCreateDialog
          open={createOpen}
          onOpenChange={(open) => {
            setCreateOpen(open);
            if (!open) setEditingPublication(null);
          }}
          editingPublication={editingPublication}
          eligibleMedia={eligibleMedia}
          onSubmit={handleSaveDraft}
          pending={pending}
          modalError={modalError}
          onClearModalError={() => setModalError(null)}
        />
      )}
    </div>
  );
}
