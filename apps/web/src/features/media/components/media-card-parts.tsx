"use client";

import * as React from "react";
import Image from "next/image";
import { Trash2 } from "lucide-react";
import { Badge, Button, Icon } from "@/components/ui";
import { ICON_MAP } from "@/config/icons";
import { cn } from "@/lib/cn";
import {
  MEDIA_PUBLIC_SCOPE_LABELS,
  type MediaAssetDTO,
  type MediaPublicScopeCode,
} from "../types/media-types";

export interface MediaStatusBadgesProps {
  categoryLabel: string;
  isOwnUpload: boolean;
  privacyReviewed: boolean;
  eligibleForPublic: boolean;
  publicScope?: MediaPublicScopeCode;
}

export function MediaStatusBadges({
  categoryLabel,
  isOwnUpload,
  privacyReviewed,
  eligibleForPublic,
  publicScope,
}: MediaStatusBadgesProps) {
  const resolvedScope: MediaPublicScopeCode =
    publicScope ??
    (eligibleForPublic ? "GALLERY_AND_PUBLICATION" : "INTERNAL");

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-xs font-medium text-muted-foreground">
        {categoryLabel}
      </span>

      {!privacyReviewed && isOwnUpload ? (
        <Badge
          variant="neutral"
          size="sm"
          icon={
            <ICON_MAP.lock
              className="w-3 h-3 text-muted-foreground shrink-0"
              aria-hidden="true"
            />
          }
          className="bg-surface border border-border text-muted-foreground"
        >
          Menunggu peninjau lain
        </Badge>
      ) : !privacyReviewed ? (
        <Badge variant="warning" size="sm">
          Menunggu tinjauan privasi
        </Badge>
      ) : resolvedScope === "GALLERY_AND_PUBLICATION" ? (
        <Badge
          variant="success"
          size="sm"
          icon={<Icon icon={ICON_MAP.checkCircle} size="xs" />}
        >
          {MEDIA_PUBLIC_SCOPE_LABELS.GALLERY_AND_PUBLICATION}
        </Badge>
      ) : resolvedScope === "PUBLICATION_ONLY" ? (
        <Badge
          variant="success"
          size="sm"
          icon={<Icon icon={ICON_MAP.checkCircle} size="xs" />}
        >
          {MEDIA_PUBLIC_SCOPE_LABELS.PUBLICATION_ONLY}
        </Badge>
      ) : (
        <Badge
          variant="info"
          size="sm"
          icon={<Icon icon={ICON_MAP.lock} size="xs" />}
        >
          {MEDIA_PUBLIC_SCOPE_LABELS.INTERNAL}
        </Badge>
      )}
    </div>
  );
}

export interface MediaThumbnailOverlayProps {
  signedReadUrl: string | null;
  title: string;
  isOwnPendingUpload: boolean;
  priority: boolean;
  onPreview?: () => void;
}

export function MediaThumbnailOverlay({
  signedReadUrl,
  title,
  isOwnPendingUpload,
  priority,
  onPreview,
}: MediaThumbnailOverlayProps) {
  return (
    <button
      type="button"
      onClick={onPreview}
      aria-label={`Lihat pratinjau penuh dokumentasi ${title}`}
      className="group relative h-20 w-20 sm:h-auto sm:w-full sm:aspect-[16/9] shrink-0 bg-surface-subtle rounded-control overflow-hidden border border-border flex items-center justify-center cursor-pointer focus-ring"
    >
      {signedReadUrl ? (
        <Image
          src={signedReadUrl}
          alt={title}
          fill
          sizes="(max-width: 640px) 80px, (max-width: 1200px) 50vw, 33vw"
          priority={priority}
          className={cn(
            "object-cover transition-transform duration-200 group-hover:scale-[1.02]",
            isOwnPendingUpload && "grayscale-[35%] opacity-80"
          )}
        />
      ) : (
        <ICON_MAP.image
          className="w-7 h-7 sm:w-10 sm:h-10 text-muted-foreground"
          aria-hidden="true"
        />
      )}
    </button>
  );
}

export interface MediaCardActionsProps {
  asset: MediaAssetDTO;
  isOwnUpload: boolean;
  canCreate: boolean;
  canReview: boolean;
  reviewPending: boolean;
  onQuickApprove: (asset: MediaAssetDTO) => void;
  onReview: (asset: MediaAssetDTO) => void;
  onArchive: (asset: MediaAssetDTO) => void;
}

export function MediaCardActions({
  asset,
  isOwnUpload,
  canCreate,
  canReview,
  reviewPending,
  onQuickApprove,
  onReview,
  onArchive,
}: MediaCardActionsProps) {
  const [confirmArchive, setConfirmArchive] = React.useState(false);
  const canArchiveOwn = isOwnUpload && canCreate;
  const needsImmediateReview =
    !asset.privacyReviewed && canReview && !isOwnUpload;

  if (!needsImmediateReview && !canArchiveOwn && !confirmArchive) {
    return null;
  }

  return (
    <div className="pt-2.5 border-t border-border-subtle space-y-2 text-xs">
      {confirmArchive && (
        <div className="rounded-control border border-danger/30 bg-danger-soft px-3 py-2 text-danger flex flex-wrap items-center justify-between gap-2">
          <span>Arsipkan dokumentasi ini?</span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={reviewPending}
              onClick={() => {
                setConfirmArchive(false);
                onArchive(asset);
              }}
            >
              Ya, arsipkan
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={reviewPending}
              onClick={() => setConfirmArchive(false)}
            >
              Batal
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {canArchiveOwn && !confirmArchive && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={reviewPending}
            onClick={() => setConfirmArchive(true)}
            leftIcon={<Icon icon={Trash2} size="xs" />}
            aria-label={`Arsipkan dokumentasi ${asset.title}`}
            className="min-h-10 sm:min-h-8 text-muted-foreground hover:text-danger"
          >
            Arsipkan
          </Button>
        )}

        {needsImmediateReview && (
          <>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={reviewPending}
              onClick={() => onReview(asset)}
              leftIcon={<Icon icon={ICON_MAP.shieldCheck} size="xs" />}
              className="min-h-10 sm:min-h-8"
            >
              Tinjau
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={reviewPending}
              onClick={() => onQuickApprove(asset)}
              leftIcon={<Icon icon={ICON_MAP.checkCircle} size="xs" />}
              className="min-h-10 sm:min-h-8"
            >
              Setujui publik
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
