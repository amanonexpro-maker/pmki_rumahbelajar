"use client";

import * as React from "react";
import Image from "next/image";
import { Eye, Pencil, RotateCcw } from "lucide-react";
import { StatusBadge } from "@/components/compositions";
import { WorkflowProgress } from "@/components/patterns";
import { Badge, Button, Icon } from "@/components/ui";
import { ICON_MAP } from "@/config/icons";
import type { PublicationStatus } from "@/lib/status";
import type { PublicationDTO } from "../types/publishing-types";
import { buildPublicationStages } from "../utils/publishing-utils";

export interface PublishingItemCardProps {
  publication: PublicationDTO;
  currentUserId: string;
  canCreate: boolean;
  canReview: boolean;
  canPublish: boolean;
  canArchive: boolean;
  pending: boolean;
  onSelect: (post: PublicationDTO) => void;
  onEditDraft: (post: PublicationDTO) => void;
  onTransition: (
    publicationId: string,
    targetStatus: PublicationStatus
  ) => void;
}

export const PublishingItemCard = React.memo(function PublishingItemCard({
  publication: post,
  currentUserId,
  canCreate,
  canReview,
  canPublish,
  canArchive,
  pending,
  onSelect,
  onEditDraft,
  onTransition,
}: PublishingItemCardProps) {
  const isAuthor = post.authorId === currentUserId;

  return (
    <article
      style={{ contentVisibility: "auto", containIntrinsicSize: "220px" }}
      className="rounded-card border border-border bg-surface p-5 sm:p-4 space-y-3 sm:space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          {post.coverSignedUrl && (
            <button
              type="button"
              onClick={() => onSelect(post)}
              aria-label={`Buka pratinjau publikasi ${post.title}`}
              className="relative h-16 w-20 shrink-0 overflow-hidden rounded-control border border-border bg-surface-subtle focus-ring"
            >
              <Image
                src={post.coverSignedUrl}
                alt={post.title}
                fill
                sizes="80px"
                className="object-cover"
              />
            </button>
          )}

          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral" size="sm">
                {post.categoryLabel}
              </Badge>
              <StatusBadge domain="publication" status={post.status} />
            </div>
            <button
              type="button"
              onClick={() => onSelect(post)}
              aria-label={`Buka pratinjau publikasi ${post.title}`}
              className="text-left group focus-ring rounded-xs block w-full"
            >
              <h2 className="text-base font-semibold text-foreground leading-snug group-hover:text-primary transition-colors duration-150">
                {post.title}
              </h2>
            </button>
            {post.excerpt && (
              <p className="text-sm sm:text-xs text-secondary-foreground leading-relaxed line-clamp-2">
                {post.excerpt}
              </p>
            )}
            {(post.attachments?.length ?? 0) > 0 && (
              <p className="text-[11px] text-muted-foreground">
                +{post.attachments?.length} foto sisipan
                {post.attachments?.some((att) => att.isEligible === false)
                  ? " (ada foto yang perlu ditinjau ulang)"
                  : ""}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onSelect(post)}
            leftIcon={<Icon icon={Eye} size="xs" />}
            aria-label={`Pratinjau publikasi ${post.title}`}
            className="min-h-11 sm:min-h-8"
          >
            Pratinjau
          </Button>

          {post.status === "DRAFT" && canCreate && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={pending}
                onClick={() => onEditDraft(post)}
                leftIcon={<Icon icon={Pencil} size="xs" />}
                className="min-h-11 sm:min-h-8"
              >
                Ubah draft
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={pending}
                onClick={() => onTransition(post.id, "PRIVACY_REVIEW")}
                leftIcon={<Icon icon={ICON_MAP.send} size="xs" />}
                className="min-h-11 sm:min-h-8"
              >
                Ajukan tinjauan privasi
              </Button>
            </>
          )}

          {post.status === "PRIVACY_REVIEW" && canReview && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={pending}
                onClick={() => onSelect(post)}
                leftIcon={<Icon icon={RotateCcw} size="xs" />}
                className="min-h-11 sm:min-h-8"
              >
                Kembalikan ke draft
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={pending}
                onClick={() => onTransition(post.id, "APPROVED")}
                leftIcon={<Icon icon={ICON_MAP.shieldCheck} size="xs" />}
                className="min-h-11 sm:min-h-8"
              >
                Setujui tinjauan privasi
              </Button>
            </>
          )}

          {post.status === "APPROVED" && canPublish && (
            <>
              {isAuthor ? (
                <span className="text-xs text-muted-foreground italic">
                  Menunggu pejabat penerbit lain (penulis ≠ penerbit)
                </span>
              ) : (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={pending}
                  onClick={() => onTransition(post.id, "PUBLISHED")}
                  leftIcon={<Icon icon={ICON_MAP.globe} size="xs" />}
                  className="min-h-11 sm:min-h-8"
                >
                  Terbitkan konten
                </Button>
              )}
            </>
          )}

          {post.status === "PUBLISHED" && canArchive && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() => onTransition(post.id, "ARCHIVED")}
              className="min-h-11 sm:min-h-8"
            >
              Arsipkan konten
            </Button>
          )}

          {post.status === "ARCHIVED" && (canCreate || canReview) && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={pending}
              onClick={() => onTransition(post.id, "DRAFT")}
              leftIcon={<Icon icon={RotateCcw} size="xs" />}
              className="min-h-11 sm:min-h-8"
            >
              Pulihkan ke draft
            </Button>
          )}
        </div>
      </div>

      <WorkflowProgress
        compact
        stages={buildPublicationStages(post.status)}
      />
    </article>
  );
});
