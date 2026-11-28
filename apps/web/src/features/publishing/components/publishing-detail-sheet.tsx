"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Pencil, RotateCcw } from "lucide-react";
import { StatusBadge } from "@/components/compositions";
import { FormBottomSheet, WorkflowProgress } from "@/components/patterns";
import {
  Badge,
  Button,
  Icon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/components/ui";
import { ICON_MAP } from "@/config/icons";
import type { PublicationStatus } from "@/lib/status";
import { formatDateID } from "@/utils/date-formatter";
import type { PublicationDTO } from "../types/publishing-types";
import { buildPublicationStages } from "../utils/publishing-utils";

export interface PublishingDetailSheetProps {
  publication: PublicationDTO | null;
  currentUserId: string;
  canCreate: boolean;
  canReview: boolean;
  canPublish: boolean;
  canArchive: boolean;
  pending: boolean;
  onClose: () => void;
  onEditDraft: (post: PublicationDTO) => void;
  onTransition: (
    publicationId: string,
    targetStatus: PublicationStatus,
    notes?: string,
    mediaPublicScope?: "PUBLICATION_ONLY" | "GALLERY_AND_PUBLICATION"
  ) => Promise<boolean>;
}

function DetailSheetActions({
  post,
  isAuthor,
  canCreate,
  canReview,
  canPublish,
  canArchive,
  pending,
  revisionNote,
  mediaScope,
  onEditDraft,
  onRunTransition,
}: {
  post: PublicationDTO;
  isAuthor: boolean;
  canCreate: boolean;
  canReview: boolean;
  canPublish: boolean;
  canArchive: boolean;
  pending: boolean;
  revisionNote: string;
  mediaScope: "PUBLICATION_ONLY" | "GALLERY_AND_PUBLICATION";
  onEditDraft: (post: PublicationDTO) => void;
  onRunTransition: (
    targetStatus: PublicationStatus,
    notes?: string,
    mediaPublicScope?: "PUBLICATION_ONLY" | "GALLERY_AND_PUBLICATION"
  ) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 w-full">
      {post.status === "DRAFT" && canCreate && (
        <>
          <Button
            type="button"
            variant="secondary"
            disabled={pending}
            onClick={() => onEditDraft(post)}
            leftIcon={<Icon icon={Pencil} size="xs" />}
          >
            Ubah draft
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={pending}
            onClick={() => onRunTransition("PRIVACY_REVIEW")}
            leftIcon={<Icon icon={ICON_MAP.send} size="xs" />}
          >
            Ajukan tinjauan privasi
          </Button>
        </>
      )}

      {post.status === "PRIVACY_REVIEW" && canReview && (
        <>
          <Button
            type="button"
            variant="secondary"
            disabled={pending}
            onClick={() =>
              onRunTransition("DRAFT", revisionNote.trim() || undefined)
            }
            leftIcon={<Icon icon={RotateCcw} size="xs" />}
          >
            Kembalikan ke draft
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={pending}
            onClick={() => onRunTransition("APPROVED", undefined, mediaScope)}
            leftIcon={<Icon icon={ICON_MAP.shieldCheck} size="xs" />}
          >
            Setujui tinjauan privasi
          </Button>
        </>
      )}

      {post.status === "APPROVED" && (canReview || canCreate) && (
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          onClick={() =>
            onRunTransition("DRAFT", revisionNote.trim() || undefined)
          }
          leftIcon={<Icon icon={RotateCcw} size="xs" />}
        >
          Kembalikan ke draft
        </Button>
      )}

      {post.status === "APPROVED" && canPublish && !isAuthor && (
        <Button
          type="button"
          variant="primary"
          disabled={pending}
          onClick={() => onRunTransition("PUBLISHED")}
          leftIcon={<Icon icon={ICON_MAP.globe} size="xs" />}
        >
          Terbitkan konten
        </Button>
      )}

      {post.status === "PUBLISHED" && canArchive && (
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          onClick={() => onRunTransition("ARCHIVED")}
        >
          Arsipkan konten
        </Button>
      )}

      {post.status === "ARCHIVED" && (canCreate || canReview) && (
        <Button
          type="button"
          variant="primary"
          disabled={pending}
          onClick={() => onRunTransition("DRAFT")}
          leftIcon={<Icon icon={RotateCcw} size="xs" />}
        >
          Pulihkan ke draft
        </Button>
      )}
    </div>
  );
}

function DetailSheetAttachments({
  attachments,
}: {
  attachments: NonNullable<PublicationDTO["attachments"]>;
}) {
  if (attachments.length === 0) return null;
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-foreground">
        Foto sisipan ({attachments.length})
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {attachments.map((att, idx) => (
          <figure
            key={`${att.mediaId}-${idx}`}
            className="rounded-control border border-border bg-surface overflow-hidden"
          >
            <div className="relative aspect-[16/10] w-full bg-surface-subtle flex items-center justify-center">
              {att.signedUrl ? (
                <Image
                  src={att.signedUrl}
                  alt={att.caption || `Foto sisipan ${idx + 1}`}
                  fill
                  sizes="(max-width: 640px) 100vw, 300px"
                  className="object-cover"
                />
              ) : (
                <Icon
                  icon={ICON_MAP.image}
                  size="md"
                  className="text-muted-foreground"
                />
              )}
              {att.isEligible === false && (
                <span className="absolute top-1.5 left-1.5 rounded-full bg-danger text-danger-foreground px-2 py-0.5 text-[10px] font-semibold">
                  Tidak layak publik
                </span>
              )}
            </div>
            <figcaption className="p-2 text-xs text-secondary-foreground">
              {att.caption?.trim() || "Tanpa keterangan foto"}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

function DetailSheetMediaScopeSelect({
  mediaScope,
  onChange,
}: {
  mediaScope: "PUBLICATION_ONLY" | "GALLERY_AND_PUBLICATION";
  onChange: (next: "PUBLICATION_ONLY" | "GALLERY_AND_PUBLICATION") => void;
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor="pub-media-scope"
        className="block text-xs font-medium text-foreground"
      >
        Tujuan simpan foto di Arsip Dokumentasi saat disetujui
      </label>
      <Select
        value={mediaScope}
        onValueChange={(val) =>
          onChange(val as "PUBLICATION_ONLY" | "GALLERY_AND_PUBLICATION")
        }
      >
        <SelectTrigger id="pub-media-scope">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="min-w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-2rem)]">
          <SelectItem value="GALLERY_AND_PUBLICATION">
            Galeri &amp; Publikasi (ikut tampil di galeri publik)
          </SelectItem>
          <SelectItem value="PUBLICATION_ONLY">
            Hanya untuk Publikasi (khusus artikel, tidak masuk galeri umum)
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

export function PublishingDetailSheet({
  publication,
  currentUserId,
  canCreate,
  canReview,
  canPublish,
  canArchive,
  pending,
  onClose,
  onEditDraft,
  onTransition,
}: PublishingDetailSheetProps) {
  const [revisionNote, setRevisionNote] = React.useState("");
  const [mediaScope, setMediaScope] = React.useState<
    "PUBLICATION_ONLY" | "GALLERY_AND_PUBLICATION"
  >("GALLERY_AND_PUBLICATION");

  if (!publication) return null;

  const isAuthor = publication.authorId === currentUserId;
  const hasAnyMedia = Boolean(
    publication.coverMediaId || (publication.attachments?.length ?? 0) > 0
  );
  const canReturnToDraft =
    (publication.status === "PRIVACY_REVIEW" && canReview) ||
    (publication.status === "APPROVED" && (canReview || canCreate));

  async function handleRunTransition(
    targetStatus: PublicationStatus,
    notes?: string,
    scope?: "PUBLICATION_ONLY" | "GALLERY_AND_PUBLICATION"
  ) {
    if (!publication) return;
    const ok = await onTransition(publication.id, targetStatus, notes, scope);
    if (ok) {
      setRevisionNote("");
      onClose();
    }
  }

  return (
    <FormBottomSheet
      open={Boolean(publication)}
      onOpenChange={(open) => {
        if (!open) {
          setRevisionNote("");
          onClose();
        }
      }}
      title={publication.title}
      description={
        <>
          {publication.categoryLabel}
          {publication.authorName ? ` · Oleh ${publication.authorName}` : ""}
          {publication.publishedAt
            ? ` · Tayang ${formatDateID(publication.publishedAt)}`
            : ` · Diperbarui ${formatDateID(publication.updatedAt)}`}
        </>
      }
      dialogClassName="max-w-2xl"
      footer={
        <DetailSheetActions
          post={publication}
          isAuthor={isAuthor}
          canCreate={canCreate}
          canReview={canReview}
          canPublish={canPublish}
          canArchive={canArchive}
          pending={pending}
          revisionNote={revisionNote}
          mediaScope={mediaScope}
          onEditDraft={(post) => {
            setRevisionNote("");
            onClose();
            onEditDraft(post);
          }}
          onRunTransition={handleRunTransition}
        />
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral" size="sm">
              {publication.categoryLabel}
            </Badge>
            <StatusBadge domain="publication" status={publication.status} />
          </div>
          {publication.status === "PUBLISHED" && (
            <Link
              href={`/kabar/${publication.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Buka halaman publik ${publication.title}`}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-ring rounded-xs"
            >
              <span>Buka halaman publik</span>
              <Icon icon={ArrowUpRight} size="xs" />
            </Link>
          )}
        </div>

        <WorkflowProgress
          compact
          stages={buildPublicationStages(publication.status)}
        />

        {(publication.eventDate || publication.eventLocation) && (
          <div className="rounded-control border border-border bg-surface-subtle/60 px-3.5 py-2.5 text-xs space-y-1">
            {publication.eventDate && (
              <p className="text-foreground">
                <span className="text-muted-foreground">Jadwal agenda: </span>
                <strong className="font-semibold">
                  {formatDateID(publication.eventDate)}
                </strong>
              </p>
            )}
            {publication.eventLocation && (
              <p className="text-secondary-foreground">
                <span className="text-muted-foreground">Lokasi kegiatan: </span>
                <span>{publication.eventLocation}</span>
              </p>
            )}
          </div>
        )}

        {publication.coverSignedUrl && (
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-control border border-border bg-surface-subtle">
            <Image
              src={publication.coverSignedUrl}
              alt={publication.title}
              fill
              sizes="(max-width: 768px) 100vw, 640px"
              className="object-cover"
            />
          </div>
        )}

        {publication.excerpt && (
          <div className="rounded-control bg-surface-subtle/60 px-3.5 py-2.5 text-xs text-secondary-foreground leading-relaxed">
            <p className="font-medium text-foreground mb-0.5">Ringkasan</p>
            <p>{publication.excerpt}</p>
          </div>
        )}

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-foreground">Isi naskah</p>
          <div className="rounded-control border border-border-subtle bg-surface p-3.5 text-sm text-foreground leading-relaxed whitespace-pre-line">
            {publication.content}
          </div>
        </div>

        <DetailSheetAttachments
          attachments={publication.attachments ?? []}
        />

        {publication.status === "APPROVED" && canPublish && isAuthor && (
          <div className="rounded-control border border-warning/30 bg-warning-soft px-3.5 py-2.5 text-xs text-warning">
            Konten ini Anda susun sendiri. Penerbitan wajib dilakukan oleh
            pejabat penerbit lain sesuai aturan pemisahan tugas.
          </div>
        )}

        {publication.status === "PRIVACY_REVIEW" &&
          canReview &&
          hasAnyMedia && (
            <DetailSheetMediaScopeSelect
              mediaScope={mediaScope}
              onChange={setMediaScope}
            />
          )}

        {canReturnToDraft && (
          <div className="space-y-1.5">
            <label
              htmlFor="pub-revision-note"
              className="block text-xs font-medium text-foreground"
            >
              Catatan revisi (opsional, disimpan bila dikembalikan ke draft)
            </label>
            <Textarea
              id="pub-revision-note"
              rows={2}
              value={revisionNote}
              onChange={(e) => setRevisionNote(e.target.value)}
              placeholder="Contoh: Mohon ganti foto sampul atau samarkan nama lengkap peserta didik..."
            />
          </div>
        )}
      </div>
    </FormBottomSheet>
  );
}
