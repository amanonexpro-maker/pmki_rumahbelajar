"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import type { MediaAssetDTO } from "../types/media-types";
import {
  MediaCardActions,
  MediaStatusBadges,
  MediaThumbnailOverlay,
} from "./media-card-parts";

export interface MediaCardProps {
  asset: MediaAssetDTO;
  isFocused: boolean;
  isOwnUpload: boolean;
  canCreate: boolean;
  canReview: boolean;
  cardError?: string;
  reviewPending: boolean;
  priority?: boolean;
  onFocus: (assetId: string) => void;
  onQuickApprove: (asset: MediaAssetDTO) => void;
  onReview: (asset: MediaAssetDTO) => void;
  onArchive: (asset: MediaAssetDTO) => void;
}

export const MediaCard = React.memo(function MediaCard({
  asset,
  isFocused,
  isOwnUpload,
  canCreate,
  canReview,
  cardError,
  reviewPending,
  priority = false,
  onFocus,
  onQuickApprove,
  onReview,
  onArchive,
}: MediaCardProps) {
  const isOwnPendingUpload = isOwnUpload && !asset.privacyReviewed;

  return (
    <article
      id={`media-card-${asset.id}`}
      tabIndex={0}
      onFocus={() => onFocus(asset.id)}
      style={{ contentVisibility: "auto", containIntrinsicSize: "360px" }}
      className={cn(
        "rounded-card border p-5 sm:p-4 space-y-3 sm:space-y-4 flex flex-col justify-between transition-colors duration-200 outline-hidden focus-ring",
        isOwnPendingUpload
          ? "border-border/70 bg-surface-subtle/80 opacity-85"
          : "border-border bg-surface",
        isFocused && !isOwnPendingUpload && "ring-2 ring-primary border-primary"
      )}
    >
      <div className="space-y-3">
        <MediaStatusBadges
          categoryLabel={asset.categoryLabel}
          isOwnUpload={isOwnUpload}
          privacyReviewed={asset.privacyReviewed}
          eligibleForPublic={asset.eligibleForPublic}
        />

        <MediaThumbnailOverlay
          signedReadUrl={asset.signedReadUrl}
          title={asset.title}
          isOwnPendingUpload={isOwnPendingUpload}
          priority={priority}
        />

        <div>
          <h2 className="text-base font-semibold text-foreground">
            {asset.title}
          </h2>
          {asset.description && (
            <p className="text-sm sm:text-xs text-secondary-foreground leading-relaxed mt-1">
              {asset.description}
            </p>
          )}
          {(asset.subjectStudentIds?.length ?? 0) > 0 && (
            <p className="text-[11px] text-muted-foreground mt-1.5">
              {asset.subjectStudentIds?.length} peserta didik ditautkan
            </p>
          )}
        </div>
      </div>

      {cardError && (
        <div
          role="alert"
          className="rounded-control border border-danger/30 bg-danger-soft p-2.5 text-xs text-danger flex items-center justify-between gap-2"
        >
          <span>{cardError}</span>
          <button
            type="button"
            onClick={() => onQuickApprove(asset)}
            className="min-h-11 sm:min-h-8 px-2 inline-flex items-center font-semibold underline hover:text-danger/80 transition-colors duration-200 shrink-0 focus-ring rounded-xs"
          >
            Coba lagi
          </button>
        </div>
      )}

      <MediaCardActions
        asset={asset}
        isOwnUpload={isOwnUpload}
        canCreate={canCreate}
        canReview={canReview}
        reviewPending={reviewPending}
        onQuickApprove={onQuickApprove}
        onReview={onReview}
        onArchive={onArchive}
      />
    </article>
  );
});
