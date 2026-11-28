/**
 * Publishing Domain Public API (11 §17).
 * Cross-domain consumers MUST ONLY import from this barrel file.
 */
export const DOMAIN_NAME = "publishing" as const;

export {
  countAwaitingPublicationsForDashboard,
  createPublicationDraft,
  getPublishedPublicationBySlug,
  getPublishingWorkspaceSummary,
  isValidPublicationTransition,
  listPublicationsForWorkspace,
  listPublishedPublicationsForPublic,
  listPublishedPublicationsForPublic as listPublishedContent,
  transitionPublicationStatus,
  updatePublicationDraft,
} from "./services/publishing-service";

export {
  createPublicationDraftAction,
  transitionPublicationStatusAction,
  updatePublicationDraftAction,
} from "./actions/publishing-actions";

export {
  authorizeArchivePublication,
  authorizeCreatePublication,
  authorizePublishPublicationWithSoD,
  authorizeReadPublications,
  authorizeReviewPublicationPrivacy,
  authorizeSubmitForPrivacyReview,
  canArchivePublication,
  canCreatePublication,
  canPublishPublicationWithSoD,
  canReadPublications,
} from "./permissions/publishing-policy";

export {
  createPublicationSchema,
  PUBLICATION_CATEGORY_VALUES,
  PUBLICATION_STATUS_VALUES,
  publicationAttachmentInputSchema,
  transitionPublicationStatusSchema,
  updatePublicationDraftSchema,
  type CreatePublicationInput,
  type PublicationAttachmentInput,
  type TransitionPublicationStatusInput,
  type UpdatePublicationDraftInput,
} from "./validators/publishing-validator";

export {
  PUBLICATION_CATEGORY_LABELS,
  type PublicationAttachmentDTO,
  type PublicationCategoryCode,
  type PublicationDTO,
  type PublishingWorkspaceSummaryDTO,
} from "./types/publishing-types";

export { PublishingWorkspaceClient } from "./components/publishing-workspace-client";

