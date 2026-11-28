import { recordAuditLog, recordDomainAuditEvent } from "@/features/audit";
import { verifyAllStudentsHavePhotoVideoConsent } from "@/features/consent";
import { getUserNamesByIds } from "@/features/identity";
import {
  ensureMediaAssetApprovedForPublication,
  getSignedMediaReadUrl,
  isMediaAssetEligibleForPublic,
} from "@/features/media";
import { getHumanErrorMessage } from "@/lib/messages";
import { PUBLICATION_STATUS_META, type PublicationStatus } from "@/lib/status";
import type { SessionUser } from "@/server/auth/session";
import { fail, ok, type ActionResult } from "@/server/contracts/result";
import {
  authorizeArchivePublication,
  authorizeCreatePublication,
  authorizePublishPublicationWithSoD,
  authorizeReadPublications,
  authorizeReviewPublicationPrivacy,
  authorizeSubmitForPrivacyReview,
} from "../permissions/publishing-policy";
import {
  countAwaitingPublicationsByUnitIds,
  findPublicationAttachmentsByPublicationIds,
  findPublicationById,
  findPublicationBySlug,
  findPublicationsByUnitIds,
  findPublishedPublicPosts,
  insertPublication,
  replacePublicationAttachments,
  summarizePublicationsByUnitIds,
  updatePublicationContentById,
  updatePublicationStatusById,
} from "../repositories/publishing-repository";
import {
  PUBLICATION_CATEGORY_LABELS,
  type PublicationAttachmentDTO,
  type PublicationCategoryCode,
  type PublicationDTO,
  type PublishingWorkspaceSummaryDTO,
} from "../types/publishing-types";
import {
  createPublicationSchema,
  transitionPublicationStatusSchema,
  updatePublicationDraftSchema,
} from "../validators/publishing-validator";

/**
 * Stored Publication Workflow State Machine (`04 §22`, `11 §17`, Product Owner Rule #5):
 * DRAFT -> PRIVACY_REVIEW -> APPROVED -> PUBLISHED -> ARCHIVED
 */
const ALLOWED_PUBLICATION_TRANSITIONS: Record<
  PublicationStatus,
  readonly PublicationStatus[]
> = {
  DRAFT: ["PRIVACY_REVIEW", "ARCHIVED"],
  PRIVACY_REVIEW: ["APPROVED", "DRAFT", "ARCHIVED"],
  APPROVED: ["PUBLISHED", "PRIVACY_REVIEW", "DRAFT"],
  PUBLISHED: ["ARCHIVED"],
  ARCHIVED: ["DRAFT"],
};

export function isValidPublicationTransition(
  from: PublicationStatus,
  to: PublicationStatus
): boolean {
  return ALLOWED_PUBLICATION_TRANSITIONS[from].includes(to);
}

function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 64);
  const suffix = String(Date.now() % 100000).padStart(5, "0");
  return `${base || "publikasi"}-${suffix}`;
}

export async function createPublicationDraft(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<PublicationDTO>> {
  const parsed = createPublicationSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ??
        getHumanErrorMessage("VALIDATION_FAILED"),
      parsed.error.flatten().fieldErrors
    );
  }

  const membership = parsed.data.serviceUnitId
    ? user?.memberships.find(
        (m) => m.serviceUnitId === parsed.data.serviceUnitId
      )
    : user?.memberships[0];

  if (!membership || !user?.id) {
    return fail("SCOPE_DENIED", getHumanErrorMessage("SCOPE_DENIED"));
  }

  const authz = authorizeCreatePublication(user, membership.serviceUnitId);
  if (!authz.success) return authz;

  let slug = generateSlug(parsed.data.title);
  const existingSlug = await findPublicationBySlug(slug);
  if (existingSlug) {
    slug = `${slug}-${Math.floor(Math.random() * 900 + 100)}`;
  }

  const created = await insertPublication({
    organizationId: membership.organizationId,
    serviceUnitId: membership.serviceUnitId,
    title: parsed.data.title,
    slug,
    category: parsed.data.category,
    excerpt:
      parsed.data.excerpt?.trim() ||
      parsed.data.content.slice(0, 140).trim() + "...",
    content: parsed.data.content,
    coverMediaId: parsed.data.coverMediaId ?? null,
    eventDate: parsed.data.eventDate ?? null,
    eventLocation: parsed.data.eventLocation ?? null,
    actorId: user.id,
  });

  const normalizedAttachments = (parsed.data.attachments ?? []).map(
    (att, idx) => ({
      mediaId: att.mediaId,
      caption: att.caption?.trim() || null,
      sortOrder: idx,
    })
  );
  if (normalizedAttachments.length > 0) {
    await replacePublicationAttachments(created.id, normalizedAttachments);
  }

  await recordAuditLog({
    organizationId: created.organizationId,
    serviceUnitId: created.serviceUnitId,
    actorId: user.id,
    action: "PublicationDraftCreated",
    entityType: "publication",
    entityId: created.id,
    description: `Membuat draft konten publikasi "${created.title}".`,
    metadata: {
      slug: created.slug,
      category: created.category,
      coverMediaId: created.coverMediaId,
      attachmentCount: normalizedAttachments.length,
    },
  });

  const cat = created.category as PublicationCategoryCode;
  return ok({
    id: created.id,
    organizationId: created.organizationId,
    serviceUnitId: created.serviceUnitId,
    title: created.title,
    slug: created.slug,
    category: cat,
    categoryLabel: PUBLICATION_CATEGORY_LABELS[cat] ?? cat,
    excerpt: created.excerpt,
    content: created.content,
    coverMediaId: created.coverMediaId,
    coverSignedUrl: null,
    attachments: normalizedAttachments.map((att) => ({
      mediaId: att.mediaId,
      caption: att.caption,
      sortOrder: att.sortOrder,
      signedUrl: null,
      isEligible: true,
    })),
    status: created.status as PublicationStatus,
    publishedAt: null,
    eventDate: created.eventDate,
    eventLocation: created.eventLocation,
    authorId: created.createdBy,
    createdAt: created.createdAt.toISOString(),
    updatedAt: created.updatedAt.toISOString(),
  });
}

export async function updatePublicationDraft(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<PublicationDTO>> {
  const parsed = updatePublicationDraftSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ??
        getHumanErrorMessage("VALIDATION_FAILED"),
      parsed.error.flatten().fieldErrors
    );
  }

  const post = await findPublicationById(parsed.data.publicationId);
  if (!post) {
    return fail("RESOURCE_NOT_FOUND", "Konten publikasi tidak ditemukan.");
  }

  const authz = authorizeSubmitForPrivacyReview(user, post.serviceUnitId);
  if (!authz.success) return authz;

  if (post.status !== "DRAFT") {
    return fail(
      "RESOURCE_CONFLICT",
      "Hanya konten berstatus Draft konten yang dapat diubah. Kembalikan ke draft terlebih dahulu bila perlu revisi."
    );
  }

  const updated = await updatePublicationContentById({
    publicationId: post.id,
    title: parsed.data.title,
    category: parsed.data.category,
    excerpt:
      parsed.data.excerpt?.trim() ||
      parsed.data.content.slice(0, 140).trim() + "...",
    content: parsed.data.content,
    coverMediaId: parsed.data.coverMediaId ?? null,
    eventDate: parsed.data.eventDate,
    eventLocation: parsed.data.eventLocation,
    actorId: user?.id ?? "",
  });

  if (!updated) {
    return fail(
      "RESOURCE_CONFLICT",
      "Draft konten tidak dapat diperbarui karena statusnya telah berubah."
    );
  }

  let normalizedAttachments: Array<{
    mediaId: string;
    caption: string | null;
    sortOrder: number;
  }> = [];
  if (parsed.data.attachments !== undefined) {
    normalizedAttachments = parsed.data.attachments.map((att, idx) => ({
      mediaId: att.mediaId,
      caption: att.caption?.trim() || null,
      sortOrder: idx,
    }));
    await replacePublicationAttachments(updated.id, normalizedAttachments);
  }

  await recordAuditLog({
    organizationId: updated.organizationId,
    serviceUnitId: updated.serviceUnitId,
    actorId: user?.id ?? null,
    action: "PublicationDraftUpdated",
    entityType: "publication",
    entityId: updated.id,
    description: `Memperbarui draft konten publikasi "${updated.title}".`,
    metadata: {
      slug: updated.slug,
      category: updated.category,
      coverMediaId: updated.coverMediaId,
      ...(parsed.data.attachments !== undefined
        ? { attachmentCount: normalizedAttachments.length }
        : {}),
    },
  });

  const cat = updated.category as PublicationCategoryCode;
  return ok({
    id: updated.id,
    organizationId: updated.organizationId,
    serviceUnitId: updated.serviceUnitId,
    title: updated.title,
    slug: updated.slug,
    category: cat,
    categoryLabel: PUBLICATION_CATEGORY_LABELS[cat] ?? cat,
    excerpt: updated.excerpt,
    content: updated.content,
    coverMediaId: updated.coverMediaId,
    coverSignedUrl: null,
    status: updated.status as PublicationStatus,
    publishedAt: updated.publishedAt ? updated.publishedAt.toISOString() : null,
    eventDate: updated.eventDate,
    eventLocation: updated.eventLocation,
    authorId: updated.createdBy,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  });
}

/**
 * Transitions publication workflow (`DRAFT -> PRIVACY_REVIEW -> APPROVED -> PUBLISHED -> ARCHIVED`).
 * Enforces:
 * - Stored state machine rules (`isValidPublicationTransition`)
 * - Role permissions + scope per stage
 * - Cover media public eligibility via `MediaService.isMediaAssetEligibleForPublic`
 * - Subject student photo/video consent via `ConsentService.verifyAllStudentsHavePhotoVideoConsent`
 * - Strict Separation of Duties on `PUBLISHED` (`author !== publisher`, even for PLATFORM_ADMIN)
 */
export async function transitionPublicationStatus(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<
  ActionResult<{
    publicationId: string;
    previousStatus: PublicationStatus;
    newStatus: PublicationStatus;
    publishedAt: string | null;
    slug?: string;
  }>
> {
  const parsed = transitionPublicationStatusSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ??
        getHumanErrorMessage("VALIDATION_FAILED"),
      parsed.error.flatten().fieldErrors
    );
  }

  const post = await findPublicationById(parsed.data.publicationId);
  if (!post) {
    return fail("RESOURCE_NOT_FOUND", "Konten publikasi tidak ditemukan.");
  }

  const currentStatus = post.status as PublicationStatus;
  const targetStatus = parsed.data.targetStatus;

  if (!isValidPublicationTransition(currentStatus, targetStatus)) {
    return fail(
      "RESOURCE_CONFLICT",
      `Perubahan status dari "${PUBLICATION_STATUS_META[currentStatus].label}" ke "${PUBLICATION_STATUS_META[targetStatus].label}" tidak sesuai urutan alur publikasi.`
    );
  }

  // Stage-specific RBAC & Policy checks
  if (targetStatus === "PRIVACY_REVIEW") {
    const authz = authorizeSubmitForPrivacyReview(user, post.serviceUnitId);
    if (!authz.success) return authz;
  } else if (targetStatus === "DRAFT") {
    // Returning to draft (from PRIVACY_REVIEW, APPROVED, or ARCHIVED):
    // allowed for editorial reviewer or author/editor.
    const reviewAuthz = authorizeReviewPublicationPrivacy(
      user,
      post.serviceUnitId
    );
    if (!reviewAuthz.success) {
      const submitAuthz = authorizeSubmitForPrivacyReview(
        user,
        post.serviceUnitId
      );
      if (!submitAuthz.success) return submitAuthz;
    }
  } else if (targetStatus === "APPROVED") {
    const authz = authorizeReviewPublicationPrivacy(user, post.serviceUnitId);
    if (!authz.success) return authz;
  } else if (targetStatus === "PUBLISHED") {
    // Separation of Duties: Author CANNOT publish their own post (Product Owner Rule #5)
    const authz = authorizePublishPublicationWithSoD(
      user,
      post.serviceUnitId,
      post.createdBy
    );
    if (!authz.success) return authz;
  } else if (targetStatus === "ARCHIVED") {
    const authz = authorizeArchivePublication(user, post.serviceUnitId);
    if (!authz.success) return authz;
  }

  // Consent & Cover Media Eligibility Gate before APPROVED or PUBLISHED
  if (targetStatus === "APPROVED" || targetStatus === "PUBLISHED") {
    if (
      parsed.data.subjectStudentIds &&
      parsed.data.subjectStudentIds.length > 0
    ) {
      const consentCheck = await verifyAllStudentsHavePhotoVideoConsent(
        parsed.data.subjectStudentIds
      );
      if (!consentCheck.allowed) {
        return fail(
          "POLICY_DENIED",
          "Publikasi tidak dapat disetujui atau diterbitkan karena terdapat peserta didik yang persetujuan foto/videonya tidak aktif atau telah dicabut."
        );
      }
    }

    const attachments = await findPublicationAttachmentsByPublicationIds([
      post.id,
    ]);

    if (targetStatus === "APPROVED" && parsed.data.mediaPublicScope) {
      const targetScope = parsed.data.mediaPublicScope;
      const allMediaIds = [
        ...(post.coverMediaId ? [post.coverMediaId] : []),
        ...attachments.map((att) => att.mediaId),
      ];
      for (const mediaId of allMediaIds) {
        const approveMediaRes = await ensureMediaAssetApprovedForPublication(
          user,
          mediaId,
          targetScope,
          parsed.data.subjectStudentIds
        );
        if (!approveMediaRes.success) {
          return approveMediaRes;
        }
      }
    } else {
      if (post.coverMediaId) {
        const mediaEligible = await isMediaAssetEligibleForPublic(
          post.coverMediaId,
          parsed.data.subjectStudentIds
        );
        if (!mediaEligible) {
          return fail(
            "POLICY_DENIED",
            "Dokumentasi sampul belum lolos tinjauan privasi atau tidak layak publik. Tinjau dokumentasi terlebih dahulu."
          );
        }
      }

      for (const att of attachments) {
        const attEligible = await isMediaAssetEligibleForPublic(
          att.mediaId,
          parsed.data.subjectStudentIds
        );
        if (!attEligible) {
          return fail(
            "POLICY_DENIED",
            "Publikasi tidak dapat disetujui atau diterbitkan karena terdapat foto sisipan yang belum lolos tinjauan privasi atau izinnya telah dicabut."
          );
        }
      }
    }
  }

  const publishedAt =
    targetStatus === "PUBLISHED"
      ? new Date()
      : targetStatus === "DRAFT"
        ? null
        : post.publishedAt;

  const updated = await updatePublicationStatusById({
    publicationId: post.id,
    status: targetStatus,
    publishedAt,
    actorId: user?.id ?? "",
  });

  if (!updated) {
    return fail("INTERNAL_ERROR", getHumanErrorMessage("INTERNAL_ERROR"));
  }

  if (targetStatus === "PUBLISHED") {
    await recordDomainAuditEvent({
      name: "PublicationPublished",
      organizationId: post.organizationId,
      serviceUnitId: post.serviceUnitId,
      actorId: user?.id ?? null,
      entityType: "publication",
      entityId: post.id,
      description: `Menerbitkan konten publikasi "${post.title}" ke portal publik.`,
      metadata: {
        slug: post.slug,
        previousStatus: currentStatus,
        newStatus: targetStatus,
        coverMediaId: post.coverMediaId,
        notes: parsed.data.notes ?? null,
      },
    });
  } else {
    await recordAuditLog({
      organizationId: post.organizationId,
      serviceUnitId: post.serviceUnitId,
      actorId: user?.id ?? null,
      action: "PublicationStatusChanged",
      entityType: "publication",
      entityId: post.id,
      description: `Mengubah status publikasi "${post.title}" dari ${PUBLICATION_STATUS_META[currentStatus].label} menjadi ${PUBLICATION_STATUS_META[targetStatus].label}.`,
      metadata: {
        previousStatus: currentStatus,
        newStatus: targetStatus,
        notes: parsed.data.notes ?? null,
      },
    });
  }

  return ok({
    publicationId: updated.id,
    previousStatus: currentStatus,
    newStatus: updated.status as PublicationStatus,
    publishedAt: updated.publishedAt ? updated.publishedAt.toISOString() : null,
    slug: post.slug,
  });
}

export async function listPublicationsForWorkspace(
  user: SessionUser | null | undefined,
  filters: { search?: string; status?: string; category?: string } = {}
): Promise<ActionResult<PublicationDTO[]>> {
  const authz = authorizeReadPublications(user);
  if (!authz.success) return authz;

  const serviceUnitIds = Array.from(
    new Set((user?.memberships ?? []).map((m) => m.serviceUnitId))
  );
  if (serviceUnitIds.length === 0) {
    return fail("SCOPE_DENIED", getHumanErrorMessage("SCOPE_DENIED"));
  }

  const rows = await findPublicationsByUnitIds({
    serviceUnitIds,
    status: filters.status,
    category: filters.category,
  });

  const searchLower = filters.search?.trim().toLowerCase() ?? "";
  const PUBLICATION_SORT_PRIORITY: Record<PublicationStatus, number> = {
    APPROVED: 0,
    PRIVACY_REVIEW: 1,
    DRAFT: 2,
    PUBLISHED: 3,
    ARCHIVED: 4,
  };
  const filteredRows = rows
    .filter(
      (row) =>
        !searchLower ||
        row.title.toLowerCase().includes(searchLower) ||
        (row.excerpt ?? "").toLowerCase().includes(searchLower)
    )
    .sort((a, b) => {
      const prioA =
        PUBLICATION_SORT_PRIORITY[a.status as PublicationStatus] ?? 99;
      const prioB =
        PUBLICATION_SORT_PRIORITY[b.status as PublicationStatus] ?? 99;
      if (prioA !== prioB) return prioA - prioB;
      return b.updatedAt.getTime() - a.updatedAt.getTime();
    });

  const authorIds = Array.from(
    new Set(
      filteredRows
        .map((row) => row.createdBy)
        .filter((id): id is string => Boolean(id))
    )
  );
  const authorNameMap =
    authorIds.length > 0 ? await getUserNamesByIds(authorIds) : new Map();

  const attachmentRows = await findPublicationAttachmentsByPublicationIds(
    filteredRows.map((row) => row.id)
  );
  const attachmentsByPubId = new Map<string, typeof attachmentRows>();
  for (const att of attachmentRows) {
    const bucket = attachmentsByPubId.get(att.publicationId) ?? [];
    bucket.push(att);
    attachmentsByPubId.set(att.publicationId, bucket);
  }

  const items: PublicationDTO[] = await Promise.all(
    filteredRows.map(async (row) => {
      let coverSignedUrl: string | null = null;
      if (row.coverMediaId) {
        const signedRes = await getSignedMediaReadUrl(user, row.coverMediaId);
        if (signedRes.success) {
          coverSignedUrl = signedRes.data.signedUrl;
        } else {
          // Fallback for roles without `media.read` (e.g. APPROVER, STAKEHOLDER):
          // cover images attached to publications are public-eligible media.
          const publicRes = await getSignedMediaReadUrl(
            null,
            row.coverMediaId,
            { forPublicChannel: true }
          );
          if (publicRes.success) {
            coverSignedUrl = publicRes.data.signedUrl;
          }
        }
      }

      const rowAttachments = attachmentsByPubId.get(row.id) ?? [];
      const attachments: PublicationAttachmentDTO[] = await Promise.all(
        rowAttachments.map(async (att) => {
          const publicRes = await getSignedMediaReadUrl(null, att.mediaId, {
            forPublicChannel: true,
          });
          let signedUrl: string | null = publicRes.success
            ? publicRes.data.signedUrl
            : null;
          if (!signedUrl) {
            const wsRes = await getSignedMediaReadUrl(user, att.mediaId);
            if (wsRes.success) {
              signedUrl = wsRes.data.signedUrl;
            }
          }
          const requiresAlreadyPublic =
            row.status === "APPROVED" || row.status === "PUBLISHED";
          return {
            mediaId: att.mediaId,
            caption: att.caption,
            sortOrder: att.sortOrder,
            signedUrl,
            isEligible: requiresAlreadyPublic
              ? publicRes.success
              : Boolean(signedUrl) || publicRes.success,
          };
        })
      );

      const cat = row.category as PublicationCategoryCode;
      return {
        id: row.id,
        organizationId: row.organizationId,
        serviceUnitId: row.serviceUnitId,
        title: row.title,
        slug: row.slug,
        category: cat,
        categoryLabel: PUBLICATION_CATEGORY_LABELS[cat] ?? cat,
        excerpt: row.excerpt,
        content: row.content,
        coverMediaId: row.coverMediaId,
        coverSignedUrl,
        attachments,
        status: row.status as PublicationStatus,
        publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
        eventDate: row.eventDate,
        eventLocation: row.eventLocation,
        authorId: row.createdBy,
        authorName: row.createdBy
          ? (authorNameMap.get(row.createdBy) ?? null)
          : null,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      };
    })
  );

  return ok(items);
}

/**
 * Public News / Publications Query (`11 §17`).
 * Strictly returns ONLY `status === "PUBLISHED"` posts and resolves cover images
 * exclusively through `MediaService.getSignedMediaReadUrl(..., { forPublicChannel: true })`.
 */
export async function listPublishedPublicationsForPublic(
  serviceUnitId?: string
): Promise<PublicationDTO[]> {
  const rows = await findPublishedPublicPosts(serviceUnitId);
  const items: PublicationDTO[] = await Promise.all(
    rows.map(async (row) => {
      let coverSignedUrl: string | null = null;
      if (row.coverMediaId) {
        const signedRes = await getSignedMediaReadUrl(null, row.coverMediaId, {
          forPublicChannel: true,
        });
        if (signedRes.success) {
          coverSignedUrl = signedRes.data.signedUrl;
        }
      }

      const cat = row.category as PublicationCategoryCode;
      return {
        id: row.id,
        organizationId: row.organizationId,
        serviceUnitId: row.serviceUnitId,
        title: row.title,
        slug: row.slug,
        category: cat,
        categoryLabel: PUBLICATION_CATEGORY_LABELS[cat] ?? cat,
        excerpt: row.excerpt,
        content: row.content,
        coverMediaId: row.coverMediaId,
        coverSignedUrl,
        status: row.status as PublicationStatus,
        publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
        eventDate: row.eventDate,
        eventLocation: row.eventLocation,
        authorId: row.createdBy,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      };
    })
  );

  return items;
}

/**
 * Public News / Publication Single Item Query by Slug (`11 §17`).
 * Strictly returns ONLY if `status === "PUBLISHED"` and resolves cover media
 * through `MediaService.getSignedMediaReadUrl(..., { forPublicChannel: true })`.
 */
export async function getPublishedPublicationBySlug(
  slug: string
): Promise<PublicationDTO | null> {
  const row = await findPublicationBySlug(slug);
  if (!row || row.status !== "PUBLISHED") {
    return null;
  }

  let coverSignedUrl: string | null = null;
  if (row.coverMediaId) {
    const signedRes = await getSignedMediaReadUrl(null, row.coverMediaId, {
      forPublicChannel: true,
    });
    if (signedRes.success) {
      coverSignedUrl = signedRes.data.signedUrl;
    }
  }

  const rawAttachments = await findPublicationAttachmentsByPublicationIds([
    row.id,
  ]);
  const resolvedAttachments = await Promise.all(
    rawAttachments.map(async (att): Promise<PublicationAttachmentDTO | null> => {
      const signedRes = await getSignedMediaReadUrl(null, att.mediaId, {
        forPublicChannel: true,
      });
      if (!signedRes.success) {
        return null;
      }
      return {
        mediaId: att.mediaId,
        caption: att.caption,
        sortOrder: att.sortOrder,
        signedUrl: signedRes.data.signedUrl,
        isEligible: true,
      };
    })
  );
  const attachments = resolvedAttachments.filter(
    (item): item is PublicationAttachmentDTO => item !== null
  );

  const cat = row.category as PublicationCategoryCode;
  return {
    id: row.id,
    organizationId: row.organizationId,
    serviceUnitId: row.serviceUnitId,
    title: row.title,
    slug: row.slug,
    category: cat,
    categoryLabel: PUBLICATION_CATEGORY_LABELS[cat] ?? cat,
    excerpt: row.excerpt,
    content: row.content,
    coverMediaId: row.coverMediaId,
    coverSignedUrl,
    attachments,
    status: row.status as PublicationStatus,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    eventDate: row.eventDate,
    eventLocation: row.eventLocation,
    authorId: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function countAwaitingPublicationsForDashboard(
  user: SessionUser | null | undefined
): Promise<number> {
  const authz = authorizeReadPublications(user);
  if (!authz.success) return 0;

  const serviceUnitIds = Array.from(
    new Set((user?.memberships ?? []).map((m) => m.serviceUnitId))
  );
  if (serviceUnitIds.length === 0) return 0;

  return countAwaitingPublicationsByUnitIds(serviceUnitIds);
}

export async function getPublishingWorkspaceSummary(
  user: SessionUser | null | undefined
): Promise<PublishingWorkspaceSummaryDTO> {
  const authz = authorizeReadPublications(user);
  if (!authz.success) {
    return { totalCount: 0, reviewCount: 0, publishedCount: 0 };
  }

  const serviceUnitIds = Array.from(
    new Set((user?.memberships ?? []).map((m) => m.serviceUnitId))
  );
  if (serviceUnitIds.length === 0) {
    return { totalCount: 0, reviewCount: 0, publishedCount: 0 };
  }

  return summarizePublicationsByUnitIds(serviceUnitIds);
}

