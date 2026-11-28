"use client";

import * as React from "react";
import { Camera, CloudOff, FileCheck2, ShieldAlert } from "lucide-react";
import { GenericFilterSelect } from "@/components/compositions";
import {
  FeedbackBanner,
  FloatingFeedbackToast,
  PageHeader,
  SearchToolbar,
} from "@/components/patterns";
import { Icon } from "@/components/ui";
import { useTierCGuard } from "@/hooks/use-tier-c-guard";
import { useUrlQueryParams } from "@/hooks/use-url-query-params";
import { PRIVACY_MESSAGES, SUCCESS_MESSAGES } from "@/lib/messages";
import { CONSENT_STATUS_META, type ConsentStatus } from "@/lib/status";
import { updateStudentConsentAction } from "../actions/consent-actions";
import type {
  ConsentWorkspaceSummaryDTO,
  StudentConsentRecordDTO,
} from "../types/consent-types";
import { ConsentEditorSheet } from "./consent-editor-sheet";
import { ConsentListSection } from "./consent-list-section";
import { ConsentStatusInfoPopover } from "./consent-status-info-popover";

export interface ConsentWorkspaceClientProps {
  consents: StudentConsentRecordDTO[];
  summary: ConsentWorkspaceSummaryDTO;
  initialSearch: string;
  initialPhotoStatus: string;
  initialDataStatus?: string;
  initialRevokedOnly?: boolean;
  initialPage?: number;
  canUpdate: boolean;
}

const CONSENTS_PAGE_SIZE = 15;

const PHOTO_STATUS_OPTIONS = [
  { value: "ALL", label: "Semua foto & video" },
  { value: "GRANTED", label: CONSENT_STATUS_META.GRANTED.label },
  { value: "DENIED", label: CONSENT_STATUS_META.DENIED.label },
  { value: "REVOKED", label: CONSENT_STATUS_META.REVOKED.label },
] as const;

const DATA_STATUS_OPTIONS = [
  { value: "ALL", label: "Semua persetujuan data" },
  { value: "GRANTED", label: CONSENT_STATUS_META.GRANTED.label },
  { value: "DENIED", label: CONSENT_STATUS_META.DENIED.label },
  { value: "REVOKED", label: CONSENT_STATUS_META.REVOKED.label },
] as const;

function ConsentSummaryCards({
  summary,
  initialPhotoStatus,
  initialDataStatus,
  initialRevokedOnly,
  onSelectAll,
  onSelectPhotoGranted,
  onSelectRevoked,
}: {
  summary: ConsentWorkspaceSummaryDTO;
  initialPhotoStatus: string;
  initialDataStatus: string;
  initialRevokedOnly: boolean;
  onSelectAll: () => void;
  onSelectPhotoGranted: () => void;
  onSelectRevoked: () => void;
}) {
  const isAllActive =
    !initialRevokedOnly &&
    initialPhotoStatus === "ALL" &&
    initialDataStatus === "ALL";
  const isPhotoGrantedActive =
    !initialRevokedOnly &&
    initialPhotoStatus === "GRANTED" &&
    initialDataStatus === "ALL";

  const cards = [
    {
      id: "all",
      label: "Semua",
      count: summary.totalCount,
      unit: "peserta",
      icon: FileCheck2,
      active: isAllActive,
      dangerAccent: false,
      onClick: onSelectAll,
    },
    {
      id: "photo-granted",
      label: "Foto & video",
      count: summary.photoGrantedCount,
      unit: "diizinkan",
      icon: Camera,
      active: isPhotoGrantedActive,
      dangerAccent: false,
      onClick: onSelectPhotoGranted,
    },
    {
      id: "revoked",
      label: "Izin dicabut",
      count: summary.revokedCount,
      unit:
        summary.personalDataRevokedCount > 0
          ? `catatan (${summary.personalDataRevokedCount} data)`
          : "catatan",
      icon: ShieldAlert,
      active: initialRevokedOnly,
      dangerAccent: summary.revokedCount > 0,
      onClick: onSelectRevoked,
    },
  ];

  return (
    <section
      aria-label="Ringkasan dan filter cepat persetujuan"
      className="grid grid-cols-3 gap-2 sm:gap-3"
    >
      {cards.map((card) => (
        <button
          key={card.id}
          type="button"
          aria-pressed={card.active}
          onClick={card.onClick}
          className={
            card.active
              ? card.id === "revoked"
                ? "rounded-control border border-danger/50 bg-danger-soft/50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition-colors cursor-pointer focus-ring"
                : "rounded-control border border-primary bg-primary-soft/45 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition-colors cursor-pointer focus-ring"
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
                card.dangerAccent
                  ? "text-danger shrink-0"
                  : card.active
                    ? "text-primary shrink-0"
                    : "text-muted-foreground shrink-0"
              }
            />
          </div>
          <p className="mt-1 flex items-baseline gap-1.5">
            <span
              className={
                card.dangerAccent
                  ? "text-xl sm:text-2xl font-bold tabular-nums text-danger"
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

function ConsentFiltersToolbar({
  searchInput,
  initialPhotoStatus,
  initialDataStatus,
  activeFilterCount,
  resultSummary,
  onSearchChange,
  onPhotoStatusChange,
  onDataStatusChange,
  onResetAll,
}: {
  searchInput: string;
  initialPhotoStatus: string;
  initialDataStatus: string;
  activeFilterCount: number;
  resultSummary?: string;
  onSearchChange: (val: string) => void;
  onPhotoStatusChange: (val: string) => void;
  onDataStatusChange: (val: string) => void;
  onResetAll: () => void;
}) {
  return (
    <SearchToolbar
      searchValue={searchInput}
      onSearchChange={onSearchChange}
      searchPlaceholder="Cari peserta didik..."
      filterCount={activeFilterCount}
      resultSummary={resultSummary}
      onResetAll={onResetAll}
      desktopFilters={
        <>
          <GenericFilterSelect
            label="Filter status persetujuan foto dan video"
            value={initialPhotoStatus}
            onChange={onPhotoStatusChange}
            options={PHOTO_STATUS_OPTIONS}
          />
          <GenericFilterSelect
            label="Filter status persetujuan data pribadi"
            value={initialDataStatus}
            onChange={onDataStatusChange}
            options={DATA_STATUS_OPTIONS}
          />
          <ConsentStatusInfoPopover align="end" />
        </>
      }
      mobileFilterContent={
        <div className="space-y-4">
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-foreground">
              Persetujuan Foto &amp; Video
            </span>
            <GenericFilterSelect
              label="Filter status persetujuan foto dan video"
              value={initialPhotoStatus}
              onChange={onPhotoStatusChange}
              options={PHOTO_STATUS_OPTIONS}
              className="w-full"
            />
          </div>
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-foreground">
              Persetujuan Data
            </span>
            <GenericFilterSelect
              label="Filter status persetujuan data pribadi"
              value={initialDataStatus}
              onChange={onDataStatusChange}
              options={DATA_STATUS_OPTIONS}
              className="w-full"
            />
          </div>
        </div>
      }
    />
  );
}

export function ConsentWorkspaceClient({
  consents,
  summary,
  initialSearch,
  initialPhotoStatus,
  initialDataStatus = "ALL",
  initialRevokedOnly = false,
  initialPage = 1,
  canUpdate,
}: ConsentWorkspaceClientProps) {
  const { updateQuery: updateUrl, pathname, router } = useUrlQueryParams();
  const [searchInput, setSearchInput] = React.useState(initialSearch);
  const searchDebounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const [selectedConsent, setSelectedConsent] =
    React.useState<StudentConsentRecordDTO | null>(null);
  const [draftPersonal, setDraftPersonal] =
    React.useState<ConsentStatus>("GRANTED");
  const [draftPhoto, setDraftPhoto] = React.useState<ConsentStatus>("DENIED");
  const [draftNotes, setDraftNotes] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    tone: "success" | "danger" | "warning";
    message: string;
  } | null>(null);

  const { isOnline, withTierCGuard } = useTierCGuard(
    "Tata Kelola & Persetujuan Laporan",
    (message) => setFeedback({ tone: "warning", message })
  );
  const isOffline = !isOnline;

  const handleSelectConsent = React.useCallback(
    (item: StudentConsentRecordDTO) => {
      setFeedback(null);
      setSelectedConsent(item);
      setDraftPersonal(item.personalDataConsent);
      setDraftPhoto(item.photoVideoConsent);
      setDraftNotes(item.notes ?? "");
    },
    []
  );

  async function handleSaveConsent(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedConsent || pending || !canUpdate) return;
    const currentConsent = selectedConsent;
    await withTierCGuard(async () => {
      setPending(true);
      setFeedback(null);
      try {
        const res = await updateStudentConsentAction({
          consentId: currentConsent.id,
          personalDataConsent: draftPersonal,
          photoVideoConsent: draftPhoto,
          notes: draftNotes.trim() || null,
        });
        if (!res.success) {
          setFeedback({ tone: "danger", message: res.error.message });
          return;
        }
        setSelectedConsent(null);
        setFeedback({
          tone: "success",
          message: SUCCESS_MESSAGES.consentUpdated,
        });
        router.refresh();
      } finally {
        setPending(false);
      }
    });
  }

  function handleResetFilters() {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    setSearchInput("");
    router.push(pathname);
  }

  const totalPages = Math.max(
    1,
    Math.ceil(consents.length / CONSENTS_PAGE_SIZE)
  );
  const safePage = Math.min(Math.max(1, initialPage), totalPages);
  const paginatedConsents = React.useMemo(() => {
    const start = (safePage - 1) * CONSENTS_PAGE_SIZE;
    return consents.slice(start, start + CONSENTS_PAGE_SIZE);
  }, [consents, safePage]);

  const activeFilterCount =
    (initialPhotoStatus !== "ALL" ? 1 : 0) +
    (initialDataStatus !== "ALL" ? 1 : 0) +
    (initialRevokedOnly ? 1 : 0);

  const resultSummary =
    consents.length > 0
      ? `Menampilkan ${(safePage - 1) * CONSENTS_PAGE_SIZE + 1}–${Math.min(safePage * CONSENTS_PAGE_SIZE, consents.length)} dari ${consents.length} catatan${initialRevokedOnly ? " · Filter aktif: Izin dicabut" : ""}`
      : undefined;

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHeader
        title="Persetujuan"
        description={`Kelola Persetujuan Data dan Persetujuan Foto & Video peserta didik secara terpisah. ${PRIVACY_MESSAGES.mediaConsentIndependent}`}
      />

      {isOffline && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-control border border-warning/40 bg-warning-soft px-4 py-3 text-xs text-foreground"
        >
          <Icon
            icon={CloudOff}
            size="sm"
            className="text-warning shrink-0 mt-0.5"
          />
          <span>
            Mode baca (offline). Pembaruan persetujuan memerlukan koneksi
            internet aktif.
          </span>
        </div>
      )}

      <ConsentSummaryCards
        summary={summary}
        initialPhotoStatus={initialPhotoStatus}
        initialDataStatus={initialDataStatus}
        initialRevokedOnly={initialRevokedOnly}
        onSelectAll={() => updateUrl({ photoStatus: null, dataStatus: null, revoked: null, page: null })}
        onSelectPhotoGranted={() => updateUrl({ photoStatus: "GRANTED", dataStatus: null, revoked: null, page: null })}
        onSelectRevoked={() => updateUrl({ photoStatus: null, dataStatus: null, revoked: "1", page: null })}
      />

      {feedback && (
        <FeedbackBanner
          tone={feedback.tone}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <ConsentFiltersToolbar
        searchInput={searchInput}
        initialPhotoStatus={initialPhotoStatus}
        initialDataStatus={initialDataStatus}
        activeFilterCount={activeFilterCount}
        resultSummary={resultSummary}
        onSearchChange={(val) => {
          setSearchInput(val);
          if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
          searchDebounceRef.current = setTimeout(() => {
            updateUrl({ search: val.trim() || null, page: null });
          }, 250);
        }}
        onPhotoStatusChange={(value) => updateUrl({ photoStatus: value, revoked: null, page: null })}
        onDataStatusChange={(value) => updateUrl({ dataStatus: value, revoked: null, page: null })}
        onResetAll={handleResetFilters}
      />

      <ConsentListSection
        paginatedConsents={paginatedConsents}
        safePage={safePage}
        totalPages={totalPages}
        hasActiveFilters={Boolean(searchInput) || activeFilterCount > 0}
        onSelectConsent={handleSelectConsent}
        onResetFilters={handleResetFilters}
        onPageChange={(nextPage) => updateUrl({ page: String(nextPage) })}
      />

      <ConsentEditorSheet
        consent={selectedConsent}
        canUpdate={canUpdate}
        draftPersonal={draftPersonal}
        onDraftPersonalChange={setDraftPersonal}
        draftPhoto={draftPhoto}
        onDraftPhotoChange={setDraftPhoto}
        draftNotes={draftNotes}
        onDraftNotesChange={setDraftNotes}
        pending={pending}
        isOffline={isOffline}
        onClose={() => setSelectedConsent(null)}
        onSubmit={handleSaveConsent}
      />

      {feedback && (
        <FloatingFeedbackToast
          tone={feedback.tone}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}
    </div>
  );
}
