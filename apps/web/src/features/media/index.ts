/**
 * Media Domain Public API (11 §15).
 * Cross-domain consumers (Publishing, Public Gallery) MUST ONLY import from this barrel file.
 */
export const DOMAIN_NAME = "media" as const;

export {
  archiveMediaAsset,
  confirmMediaUpload,
  countUnreviewedMediaForDashboard,
  createMediaUploadUrl,
  ensureMediaAssetApprovedForPublication,
  getMediaWorkspaceSummary,
  getSignedMediaReadUrl,
  isMediaAssetEligibleForPublic,
  listMediaAssetsForWorkspace,
  listMediaEligibleForPublication,
  listPublicGalleryMedia,
  reviewMediaAssetPrivacy,
} from "./services/media-service";

export {
  archiveMediaAssetAction,
  confirmMediaUploadAction,
  createMediaUploadUrlAction,
  reviewMediaAssetPrivacyAction,
} from "./actions/media-actions";

export {
  authorizeArchiveMediaAsset,
  authorizeCreateMedia,
  authorizeReadMedia,
  authorizeReviewMediaWithSoD,
  canArchiveMediaAsset,
  canCreateMedia,
  canReadMedia,
  canReviewMediaAsset,
} from "./permissions/media-policy";

export {
  ALLOWED_MEDIA_MIME_TYPES,
  archiveMediaAssetSchema,
  confirmMediaUploadSchema,
  createUploadUrlSchema,
  MAX_MEDIA_FILE_SIZE_BYTES,
  MEDIA_CATEGORY_VALUES,
  MEDIA_PUBLIC_SCOPE_VALUES,
  reviewMediaAssetSchema,
  type ArchiveMediaAssetInput,
  type ConfirmMediaUploadInput,
  type CreateUploadUrlInput,
  type ReviewMediaAssetInput,
} from "./validators/media-validator";

export {
  MEDIA_CATEGORY_LABELS,
  MEDIA_PUBLIC_SCOPE_LABELS,
  type CreateUploadUrlResultDTO,
  type MediaAssetDTO,
  type MediaCategoryCode,
  type MediaPublicScopeCode,
  type MediaStudentOptionDTO,
  type MediaWorkspaceSummaryDTO,
} from "./types/media-types";

export { MediaWorkspaceClient } from "./components/media-workspace-client";

