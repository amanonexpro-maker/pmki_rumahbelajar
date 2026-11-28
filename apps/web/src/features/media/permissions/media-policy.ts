import type { SessionUser } from "@/server/auth/session";
import { authorize, can } from "@/server/permissions";

/**
 * Media Domain Authorization & Separation of Duties Policies (05 §8, §15, U-10).
 *
 * CRITICAL RULE (U-10 & Product Owner Rule #4):
 * The user who uploaded a media asset (`uploadedBy`) MUST NOT be the privacy reviewer
 * of that same asset (`requireSeparationOfDuties: true`). Wins even over PLATFORM_ADMIN.
 */
export function canReadMedia(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
): boolean {
  return can(user, "media.read", { serviceUnitId });
}

export function authorizeReadMedia(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
) {
  return authorize(user, "media.read", { serviceUnitId });
}

export function canCreateMedia(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
): boolean {
  return can(user, "media.create", { serviceUnitId });
}

export function authorizeCreateMedia(
  user: SessionUser | null | undefined,
  serviceUnitId: string
) {
  return authorize(user, "media.create", { serviceUnitId });
}

export function canReviewMediaAsset(
  user: SessionUser | null | undefined,
  serviceUnitId: string,
  uploadedByUserId: string | null
): boolean {
  return can(user, "media.review", {
    serviceUnitId,
    requireSeparationOfDuties: true,
    resourceOwnerId: uploadedByUserId,
  });
}

export function authorizeReviewMediaWithSoD(
  user: SessionUser | null | undefined,
  serviceUnitId: string,
  uploadedByUserId: string | null
) {
  return authorize(user, "media.review", {
    serviceUnitId,
    requireSeparationOfDuties: true,
    resourceOwnerId: uploadedByUserId,
  });
}

export function canArchiveMediaAsset(
  user: SessionUser | null | undefined,
  serviceUnitId: string,
  uploadedByUserId: string | null
): boolean {
  if (
    can(user, "media.archive", { serviceUnitId }) ||
    can(user, "media.delete", { serviceUnitId }) ||
    can(user, "media.review", { serviceUnitId })
  ) {
    return true;
  }
  return Boolean(
    user?.id &&
      uploadedByUserId &&
      user.id === uploadedByUserId &&
      can(user, "media.create", { serviceUnitId })
  );
}

export function authorizeArchiveMediaAsset(
  user: SessionUser | null | undefined,
  serviceUnitId: string,
  uploadedByUserId: string | null
) {
  const archive = authorize(user, "media.archive", { serviceUnitId });
  if (archive.success) return archive;
  const del = authorize(user, "media.delete", { serviceUnitId });
  if (del.success) return del;
  const review = authorize(user, "media.review", { serviceUnitId });
  if (review.success) return review;

  if (user?.id && uploadedByUserId && user.id === uploadedByUserId) {
    const create = authorize(user, "media.create", { serviceUnitId });
    if (create.success) return create;
  }

  return review;
}

