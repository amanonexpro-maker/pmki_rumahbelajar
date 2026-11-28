"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
import { StatusBadge } from "@/components/compositions";
import { Button, Icon } from "@/components/ui";
import { ICON_MAP } from "@/config/icons";
import type { PublicationStatus } from "@/lib/status";
import { formatDateID } from "@/utils/date-formatter";
import type { PublicationDTO } from "../types/publishing-types";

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
    targetStatus: PublicationStatus,
    notes?: string,
    mediaPublicScope?: "PUBLICATION_ONLY" | "GALLERY_AND_PUBLICATION"
  ) => void;
}

export const PublishingItemCard = React.memo(function PublishingItemCard({
  publication: post,
  currentUserId,
  canCreate,
  canReview,
  canPublish,
  pending,
  onSelect,
  onTransition,
}: PublishingItemCardProps) {
  const isAuthor = post.authorId === currentUserId;
  const attachmentCount = post.attachments?.length ?? 0;
  const hasIneligibleAttachment = Boolean(
    post.attachments?.some((att) => att.isEligible === false)
  );

  const showSubmitButton = post.status === "DRAFT" && canCreate;
  const showApproveButton = post.status === "PRIVACY_REVIEW" && canReview;
  const showPublishButton =
    post.status === "APPROVED" && canPublish && !isAuthor;
  const showSoDNotice = post.status === "APPROVED" && canPublish && isAuthor;
  const hasActionRow =
    showSubmitButton || showApproveButton || showPublishButton || showSoDNotice;

  return (
    <article
      style={{ contentVisibility: "auto", containIntrinsicSize: "130px" }}
      className="rounded-card border border-border bg-surface p-3.5 sm:p-4 space-y-2.5 hover:border-border-strong transition-colors"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground min-w-0">
          <span className="font-medium">{post.categoryLabel}</span>
          {post.authorName && (
            <>
              <span>·</span>
              <span className="truncate">Oleh {post.authorName}</span>
            </>
          )}
          {post.publishedAt ? (
            <>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">
                Tayang {formatDateID(post.publishedAt)}
              </span>
            </>
          ) : (
            <>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">
                {formatDateID(post.updatedAt)}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <StatusBadge domain="publication" status={post.status} />
          <button
            type="button"
            onClick={() => onSelect(post)}
            aria-label={`Buka detail publikasi ${post.title}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-control text-muted-foreground hover:text-foreground hover:bg-surface-subtle transition-colors cursor-pointer focus-ring"
          >
            <Icon icon={ChevronRight} size="sm" />
          </button>
        </div>
      </div>

      <div className="flex items-start gap-3">
        {post.coverSignedUrl && (
          <button
            type="button"
            onClick={() => onSelect(post)}
            aria-label={`Buka pratinjau publikasi ${post.title}`}
            className="relative h-14 w-14 sm:h-16 sm:w-20 shrink-0 overflow-hidden rounded-control border border-border bg-surface-subtle cursor-pointer focus-ring"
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

        <div className="min-w-0 flex-1 space-y-1">
          <button
            type="button"
            onClick={() => onSelect(post)}
            aria-label={`Buka pratinjau publikasi ${post.title}`}
            className="text-left group focus-ring rounded-xs block w-full cursor-pointer"
          >
            <h2 className="text-sm sm:text-base font-semibold text-foreground leading-snug group-hover:text-primary transition-colors line-clamp-2">
              {post.title}
            </h2>
          </button>

          {post.excerpt && (
            <p className="hidden sm:line-clamp-1 text-xs text-secondary-foreground leading-relaxed">
              {post.excerpt}
            </p>
          )}

          {(attachmentCount > 0 || post.eventDate) && (
            <p className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-2">
              {post.eventDate && (
                <span>Agenda: {formatDateID(post.eventDate)}</span>
              )}
              {attachmentCount > 0 && (
                <span
                  className={
                    hasIneligibleAttachment ? "text-danger font-medium" : ""
                  }
                >
                  +{attachmentCount} foto sisipan
                  {hasIneligibleAttachment ? " (perlu tinjau ulang)" : ""}
                </span>
              )}
            </p>
          )}
        </div>
      </div>

      {hasActionRow && (
        <div className="pt-2 border-t border-border-subtle flex flex-wrap items-center justify-end gap-2">
          {showSubmitButton && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={pending}
              onClick={() => onTransition(post.id, "PRIVACY_REVIEW")}
              leftIcon={<Icon icon={ICON_MAP.send} size="xs" />}
              className="min-h-10 sm:min-h-8"
            >
              Ajukan tinjauan
            </Button>
          )}

          {showApproveButton && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={pending}
              onClick={() =>
                onTransition(
                  post.id,
                  "APPROVED",
                  undefined,
                  "GALLERY_AND_PUBLICATION"
                )
              }
              leftIcon={<Icon icon={ICON_MAP.shieldCheck} size="xs" />}
              className="min-h-10 sm:min-h-8"
            >
              Setujui privasi
            </Button>
          )}

          {showSoDNotice && (
            <span className="text-xs text-muted-foreground italic">
              Menunggu pejabat penerbit lain
            </span>
          )}

          {showPublishButton && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={pending}
              onClick={() => onTransition(post.id, "PUBLISHED")}
              leftIcon={<Icon icon={ICON_MAP.globe} size="xs" />}
              className="min-h-10 sm:min-h-8"
            >
              Terbitkan
            </Button>
          )}
        </div>
      )}
    </article>
  );
});
