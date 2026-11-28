import { uuidv7 } from "uuidv7";
import { recordAuditLog } from "@/features/audit";
import { verifyAllStudentsHavePhotoVideoConsent } from "@/features/consent";
import { getUserNamesByIds } from "@/features/identity";
import { getHumanErrorMessage } from "@/lib/messages";
import type { SessionUser } from "@/server/auth/session";
import { fail, ok, type ActionResult } from "@/server/contracts/result";
import {
  createPrivateStorageSignedReadUrl,
  createPrivateStorageSignedUploadUrl,
  getMediaBucketName,
  getMediaSignedUrlTtlSeconds,
} from "@/server/upload/storage-admin";
import {
  authorizeArchiveMediaAsset,
  authorizeCreateMedia,
  authorizeReadMedia,
  authorizeReviewMediaWithSoD,
} from "../permissions/media-policy";
import {
  countUnreviewedMediaByUnitIds,
  findMediaAssetByFilePath,
  findMediaAssetById,
  findMediaAssetsByUnitIds,
  findPublicEligibleMediaAssets,
  insertMediaAsset,
  softArchiveMediaAssetById,
  summarizeMediaAssetsByUnitIds,
  updateMediaAssetPrivacyStatus,
} from "../repositories/media-repository";
import {
  MEDIA_CATEGORY_LABELS,
  MEDIA_PUBLIC_SCOPE_LABELS,
  type CreateUploadUrlResultDTO,
  type MediaAssetDTO,
  type MediaCategoryCode,
  type MediaPublicScopeCode,
  type MediaWorkspaceSummaryDTO,
} from "../types/media-types";
import {
  archiveMediaAssetSchema,
  confirmMediaUploadSchema,
  createUploadUrlSchema,
  reviewMediaAssetSchema,
} from "../validators/media-validator";

/**
 * Media Domain Application Service (11 §15, 04 §19, 09 §30, ADR-13 D-23, D-29).
 *
 * 1. Three-step upload flow (`createMediaUploadUrl` -> client PUT -> `confirmMediaUpload`).
 * 2. Strict Separation of Duties on privacy review (`uploader !== reviewer`).
 * 3. Consent enforcement via `ConsentService.verifyAllStudentsHavePhotoVideoConsent`.
 * 4. Server-generated signed read URLs with TTL > page cache revalidate window.
 */
function sanitizeStorageFileName(rawName: string): string {
  return rawName
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export async function createMediaUploadUrl(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<CreateUploadUrlResultDTO>> {
  const parsed = createUploadUrlSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ??
        getHumanErrorMessage("VALIDATION_FAILED"),
      parsed.error.flatten().fieldErrors
    );
  }

  const targetUnitId =
    parsed.data.serviceUnitId ?? user?.memberships[0]?.serviceUnitId;
  if (!targetUnitId) {
    return fail("SCOPE_DENIED", getHumanErrorMessage("SCOPE_DENIED"));
  }

  const authz = authorizeCreateMedia(user, targetUnitId);
  if (!authz.success) return authz;

  const safeName = sanitizeStorageFileName(parsed.data.fileName);
  const filePath = `units/${targetUnitId}/${uuidv7()}-${safeName}`;

  const signed = await createPrivateStorageSignedUploadUrl(filePath);
  if (!signed) {
    return fail(
      "INTERNAL_ERROR",
      "Gagal membuat tautan unggah berpenanda tangan di penyimpanan privat."
    );
  }

  return ok({
    filePath: signed.path,
    signedUrl: signed.signedUrl,
    token: signed.token,
    bucket: getMediaBucketName(),
  });
}

export async function confirmMediaUpload(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<MediaAssetDTO>> {
  const parsed = confirmMediaUploadSchema.safeParse(rawInput);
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

  const authz = authorizeCreateMedia(user, membership.serviceUnitId);
  if (!authz.success) return authz;

  // Idempotency guard: prevent duplicate confirmUpload on the same filePath
  const duplicate = await findMediaAssetByFilePath(
    membership.serviceUnitId,
    parsed.data.filePath
  );
  if (duplicate) {
    return fail(
      "RESOURCE_CONFLICT",
      "Berkas dokumentasi ini sudah pernah dikonfirmasi sebelumnya."
    );
  }

  const created = await insertMediaAsset({
    organizationId: membership.organizationId,
    serviceUnitId: membership.serviceUnitId,
    title: parsed.data.title,
    description: parsed.data.description ?? null,
    filePath: parsed.data.filePath,
    mimeType: parsed.data.mimeType,
    fileSize: parsed.data.fileSize,
    category: parsed.data.category,
    capturedDate: parsed.data.capturedDate ?? null,
    subjectStudentIds: parsed.data.subjectStudentIds ?? [],
    actorId: user.id,
  });

  await recordAuditLog({
    organizationId: created.organizationId,
    serviceUnitId: created.serviceUnitId,
    actorId: user.id,
    action: "MediaUploaded",
    entityType: "media_asset",
    entityId: created.id,
    description: `Mengunggah dokumentasi "${created.title}" ke bucket privat (menunggu tinjauan privasi).`,
    metadata: {
      filePath: created.filePath,
      mimeType: created.mimeType,
      fileSize: created.fileSize,
      category: created.category,
      subjectStudentIds: parsed.data.subjectStudentIds ?? [],
    },
  });

  const cat = created.category as MediaCategoryCode;
  return ok({
    id: created.id,
    organizationId: created.organizationId,
    serviceUnitId: created.serviceUnitId,
    title: created.title,
    description: created.description,
    filePath: created.filePath,
    mimeType: created.mimeType,
    fileSize: created.fileSize,
    category: cat,
    categoryLabel: MEDIA_CATEGORY_LABELS[cat] ?? cat,
    privacyReviewed: created.privacyReviewed,
    eligibleForPublic: created.eligibleForPublic,
    reviewedBy: created.reviewedBy,
    reviewedAt: null,
    capturedDate: created.capturedDate,
    uploadedBy: created.createdBy,
    subjectStudentIds: created.subjectStudentIds ?? [],
    createdAt: created.createdAt.toISOString(),
    signedReadUrl: null,
    signedUrlTtlSeconds: null,
  });
}

export async function reviewMediaAssetPrivacy(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<
  ActionResult<{
    mediaId: string;
    privacyReviewed: boolean;
    eligibleForPublic: boolean;
    publicScope: MediaPublicScopeCode;
  }>
> {
  const parsed = reviewMediaAssetSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ??
        getHumanErrorMessage("VALIDATION_FAILED"),
      parsed.error.flatten().fieldErrors
    );
  }

  const asset = await findMediaAssetById(parsed.data.mediaId);
  if (!asset) {
    return fail("RESOURCE_NOT_FOUND", "Dokumentasi tidak ditemukan.");
  }

  // Separation of Duties (U-10, 05 §15): Uploader CANNOT review their own upload
  const authz = authorizeReviewMediaWithSoD(
    user,
    asset.serviceUnitId,
    asset.createdBy
  );
  if (!authz.success) return authz;

  const resolvedScope: MediaPublicScopeCode =
    parsed.data.publicScope ??
    (parsed.data.eligibleForPublic ? "GALLERY_AND_PUBLICATION" : "INTERNAL");
  const eligibleForPublic = resolvedScope !== "INTERNAL";

  const effectiveSubjectIds =
    parsed.data.subjectStudentIds ?? asset.subjectStudentIds ?? [];

  // Consent enforcement: if marking public-eligible with subject students, all must have GRANTED photo/video consent
  if (eligibleForPublic && effectiveSubjectIds.length > 0) {
    const consentCheck =
      await verifyAllStudentsHavePhotoVideoConsent(effectiveSubjectIds);
    if (!consentCheck.allowed) {
      return fail(
        "POLICY_DENIED",
        "Dokumentasi tidak dapat disetujui untuk kanal publik karena terdapat peserta didik tanpa persetujuan foto & video aktif."
      );
    }
  }

  const updated = await updateMediaAssetPrivacyStatus({
    mediaId: asset.id,
    privacyReviewed: true,
    eligibleForPublic,
    publicScope: resolvedScope,
    reviewerId: user?.id ?? null,
    title: parsed.data.title,
    description:
      parsed.data.description !== undefined
        ? parsed.data.description?.trim() || null
        : undefined,
    category: parsed.data.category,
    capturedDate:
      parsed.data.capturedDate !== undefined
        ? parsed.data.capturedDate || null
        : undefined,
    subjectStudentIds: parsed.data.subjectStudentIds,
  });

  if (!updated) {
    return fail("INTERNAL_ERROR", getHumanErrorMessage("INTERNAL_ERROR"));
  }

  await recordAuditLog({
    organizationId: asset.organizationId,
    serviceUnitId: asset.serviceUnitId,
    actorId: user?.id ?? null,
    action: "MediaPrivacyReviewed",
    entityType: "media_asset",
    entityId: asset.id,
    description:
      resolvedScope === "INTERNAL"
        ? `Menetapkan dokumentasi "${updated.title}" sebagai ${MEDIA_PUBLIC_SCOPE_LABELS.INTERNAL}.`
        : `Menyetujui dokumentasi "${updated.title}" (${MEDIA_PUBLIC_SCOPE_LABELS[resolvedScope]}) setelah tinjauan privasi.`,
    metadata: {
      privacyReviewed: updated.privacyReviewed,
      eligibleForPublic: updated.eligibleForPublic,
      publicScope: resolvedScope,
      previousTitle: asset.title,
      updatedTitle: updated.title,
      reviewNotes: parsed.data.reviewNotes ?? null,
      subjectStudentIds: parsed.data.subjectStudentIds ?? [],
    },
  });

  return ok({
    mediaId: updated.id,
    privacyReviewed: updated.privacyReviewed,
    eligibleForPublic: updated.eligibleForPublic,
    publicScope: resolvedScope,
  });
}

/**
 * Generates a short-lived server signed URL for reading a private media asset (D-23, D-29).
 * - Public channel requests REQUIRE `privacyReviewed === true && eligibleForPublic === true`.
 * - If `subjectStudentIds` are supplied, live consent is re-verified; if any consent was
 *   REVOKED/DENIED, public eligibility is immediately blocked and revoked in DB.
 */
function resolveFallbackGalleryPath(filePath: string): string | null {
  const galleryMatch = filePath.match(/(griya_asih_\d+\.jpg)$/i);
  if (galleryMatch?.[1]) {
    return `/images/gallery/${galleryMatch[1]}`;
  }
  return null;
}

async function resolveMediaReadUrl(
  filePath: string,
  ttlSeconds: number
): Promise<string | null> {
  const signed = await createPrivateStorageSignedReadUrl(filePath, ttlSeconds);
  return signed?.signedUrl ?? resolveFallbackGalleryPath(filePath);
}

export async function getSignedMediaReadUrl(
  user: SessionUser | null | undefined,
  mediaId: string,
  options?: {
    forPublicChannel?: boolean;
    subjectStudentIds?: string[];
  }
): Promise<
  ActionResult<{
    mediaId: string;
    signedUrl: string;
    ttlSeconds: number;
    expiresAt: string;
  }>
> {
  const asset = await findMediaAssetById(mediaId);
  if (!asset) {
    return fail("RESOURCE_NOT_FOUND", "Dokumentasi tidak ditemukan.");
  }

  const effectiveSubjectIds = Array.from(
    new Set([
      ...(asset.subjectStudentIds ?? []),
      ...(options?.subjectStudentIds ?? []),
    ])
  );
  const shouldVerifyConsent =
    effectiveSubjectIds.length > 0 &&
    (Boolean(options?.forPublicChannel) ||
      Boolean(options?.subjectStudentIds?.length));

  if (shouldVerifyConsent) {
    const consentCheck =
      await verifyAllStudentsHavePhotoVideoConsent(effectiveSubjectIds);
    if (!consentCheck.allowed) {
      if (asset.eligibleForPublic) {
        await updateMediaAssetPrivacyStatus({
          mediaId: asset.id,
          privacyReviewed: asset.privacyReviewed,
          eligibleForPublic: false,
          publicScope: "INTERNAL",
          reviewerId: user?.id ?? asset.reviewedBy,
        });
      }
      return fail(
        "POLICY_DENIED",
        "Persetujuan foto & video peserta didik telah dicabut. Dokumentasi ditarik dari akses publik."
      );
    }
  }

  if (options?.forPublicChannel) {
    if (!asset.privacyReviewed || !asset.eligibleForPublic) {
      return fail(
        "POLICY_DENIED",
        "Dokumentasi ini belum lolos tinjauan privasi untuk ditampilkan di kanal publik."
      );
    }
  } else {
    const authz = authorizeReadMedia(user, asset.serviceUnitId);
    if (!authz.success) return authz;
  }

  const ttlSeconds = getMediaSignedUrlTtlSeconds();
  const signed = await createPrivateStorageSignedReadUrl(
    asset.filePath,
    ttlSeconds
  );

  // If the file object exists in storage, return its Supabase signed URL;
  // for seeded gallery paths before physical file upload, return the verified gallery asset path
  const resolvedUrl =
    signed?.signedUrl ?? resolveFallbackGalleryPath(asset.filePath);
  if (!resolvedUrl) {
    return fail(
      "RESOURCE_NOT_FOUND",
      "Berkas dokumentasi belum tersedia di penyimpanan."
    );
  }
  const expiresAt =
    signed?.expiresAt ??
    new Date(Date.now() + ttlSeconds * 1000).toISOString();

  return ok({
    mediaId: asset.id,
    signedUrl: resolvedUrl,
    ttlSeconds,
    expiresAt,
  });
}

export async function isMediaAssetEligibleForPublic(
  mediaId: string,
  subjectStudentIds?: string[]
): Promise<boolean> {
  const asset = await findMediaAssetById(mediaId);
  if (!asset || !asset.privacyReviewed || !asset.eligibleForPublic) {
    return false;
  }
  const effectiveSubjectIds = Array.from(
    new Set([...(asset.subjectStudentIds ?? []), ...(subjectStudentIds ?? [])])
  );
  if (effectiveSubjectIds.length > 0) {
    const check =
      await verifyAllStudentsHavePhotoVideoConsent(effectiveSubjectIds);
    if (!check.allowed) {
      await updateMediaAssetPrivacyStatus({
        mediaId: asset.id,
        privacyReviewed: asset.privacyReviewed,
        eligibleForPublic: false,
        publicScope: "INTERNAL",
        reviewerId: asset.reviewedBy,
      });
      return false;
    }
  }
  return true;
}

/**
 * Ensures a media asset attached to a publication has passed privacy review:
 * - If already public-eligible, re-verifies live consent.
 * - If unreviewed or internal, runs full `reviewMediaAssetPrivacy` (enforcing SoD `uploader !== reviewer`,
 *   student photo/video consent, and audit logging) to promote it into Dokumentasi in one pass.
 */
export async function ensureMediaAssetApprovedForPublication(
  user: SessionUser | null | undefined,
  mediaId: string,
  publicScope: "PUBLICATION_ONLY" | "GALLERY_AND_PUBLICATION" = "GALLERY_AND_PUBLICATION",
  subjectStudentIds?: string[]
): Promise<ActionResult<{ mediaId: string }>> {
  const asset = await findMediaAssetById(mediaId);
  if (!asset) {
    return fail("RESOURCE_NOT_FOUND", "Dokumentasi lampiran tidak ditemukan.");
  }

  if (asset.privacyReviewed && asset.eligibleForPublic) {
    const stillEligible = await isMediaAssetEligibleForPublic(
      mediaId,
      subjectStudentIds
    );
    if (!stillEligible) {
      return fail(
        "POLICY_DENIED",
        "Persetujuan foto & video peserta didik pada dokumentasi lampiran tidak aktif atau telah dicabut."
      );
    }
    return ok({ mediaId });
  }

  const reviewRes = await reviewMediaAssetPrivacy(user, {
    mediaId,
    publicScope,
    subjectStudentIds,
    reviewNotes: "Disetujui melalui tinjauan privasi konten Publikasi.",
  });
  if (!reviewRes.success) {
    return reviewRes;
  }

  return ok({ mediaId });
}

export async function listMediaAssetsForWorkspace(
  user: SessionUser | null | undefined,
  filters: { search?: string; category?: string; eligibility?: string } = {}
): Promise<ActionResult<MediaAssetDTO[]>> {
  const authz = authorizeReadMedia(user);
  if (!authz.success) return authz;

  const serviceUnitIds = Array.from(
    new Set((user?.memberships ?? []).map((m) => m.serviceUnitId))
  );
  if (serviceUnitIds.length === 0) {
    return fail("SCOPE_DENIED", getHumanErrorMessage("SCOPE_DENIED"));
  }

  const rows = await findMediaAssetsByUnitIds({
    serviceUnitIds,
    category: filters.category,
    eligibility: filters.eligibility,
  });

  const searchLower = filters.search?.trim().toLowerCase() ?? "";
  const ttlSeconds = getMediaSignedUrlTtlSeconds();

  const filteredRows = rows.filter(
    (row) =>
      !searchLower ||
      row.title.toLowerCase().includes(searchLower) ||
      (row.description ?? "").toLowerCase().includes(searchLower)
  );

  const userIds = Array.from(
    new Set(
      filteredRows
        .flatMap((row) => [row.createdBy, row.reviewedBy])
        .filter((id): id is string => Boolean(id))
    )
  );
  const userNameMap =
    userIds.length > 0 ? await getUserNamesByIds(userIds) : new Map();

  const items: MediaAssetDTO[] = await Promise.all(
    filteredRows.map(async (row) => {
      const cat = row.category as MediaCategoryCode;
      const signedReadUrl = await resolveMediaReadUrl(row.filePath, ttlSeconds);
      return {
        id: row.id,
        organizationId: row.organizationId,
        serviceUnitId: row.serviceUnitId,
        title: row.title,
        description: row.description,
        filePath: row.filePath,
        mimeType: row.mimeType,
        fileSize: row.fileSize,
        category: cat,
        categoryLabel: MEDIA_CATEGORY_LABELS[cat] ?? cat,
        privacyReviewed: row.privacyReviewed,
        eligibleForPublic: row.eligibleForPublic,
        publicScope:
          (row.publicScope as MediaPublicScopeCode | undefined) ??
          (row.eligibleForPublic ? "GALLERY_AND_PUBLICATION" : "INTERNAL"),
        reviewedBy: row.reviewedBy,
        reviewedByName: row.reviewedBy
          ? (userNameMap.get(row.reviewedBy) ?? null)
          : null,
        reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
        capturedDate: row.capturedDate,
        uploadedBy: row.createdBy,
        uploadedByName: row.createdBy
          ? (userNameMap.get(row.createdBy) ?? null)
          : null,
        subjectStudentIds: row.subjectStudentIds ?? [],
        createdAt: row.createdAt.toISOString(),
        signedReadUrl,
        signedUrlTtlSeconds: ttlSeconds,
      };
    })
  );

  return ok(items);
}

async function mapEligibleMediaRows(
  rows: Awaited<ReturnType<typeof findPublicEligibleMediaAssets>>
): Promise<MediaAssetDTO[]> {
  const ttlSeconds = getMediaSignedUrlTtlSeconds();

  const resolved = await Promise.all(
    rows.map(async (row): Promise<MediaAssetDTO | null> => {
      const subjectIds = row.subjectStudentIds ?? [];
      if (subjectIds.length > 0) {
        const consentCheck =
          await verifyAllStudentsHavePhotoVideoConsent(subjectIds);
        if (!consentCheck.allowed) {
          await updateMediaAssetPrivacyStatus({
            mediaId: row.id,
            privacyReviewed: row.privacyReviewed,
            eligibleForPublic: false,
            publicScope: "INTERNAL",
            reviewerId: row.reviewedBy,
          });
          return null;
        }
      }

      const cat = row.category as MediaCategoryCode;
      const signedReadUrl = await resolveMediaReadUrl(row.filePath, ttlSeconds);

      return {
        id: row.id,
        organizationId: row.organizationId,
        serviceUnitId: row.serviceUnitId,
        title: row.title,
        description: row.description,
        filePath: row.filePath,
        mimeType: row.mimeType,
        fileSize: row.fileSize,
        category: cat,
        categoryLabel: MEDIA_CATEGORY_LABELS[cat] ?? cat,
        privacyReviewed: row.privacyReviewed,
        eligibleForPublic: row.eligibleForPublic,
        publicScope:
          (row.publicScope as MediaPublicScopeCode | undefined) ??
          "GALLERY_AND_PUBLICATION",
        reviewedBy: row.reviewedBy,
        reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
        capturedDate: row.capturedDate,
        uploadedBy: row.createdBy,
        subjectStudentIds: subjectIds,
        createdAt: row.createdAt.toISOString(),
        signedReadUrl,
        signedUrlTtlSeconds: ttlSeconds,
      };
    })
  );

  return resolved.filter((item): item is MediaAssetDTO => item !== null);
}

/**
 * Public Gallery Query (`04 §19`, `11 §15`, ADR-13 D-23, D-29).
 * ONLY returns media assets with `publicScope === "GALLERY_AND_PUBLICATION"`.
 */
export async function listPublicGalleryMedia(
  serviceUnitId?: string
): Promise<MediaAssetDTO[]> {
  const rows = await findPublicEligibleMediaAssets(serviceUnitId, {
    forPublication: false,
  });
  return mapEligibleMediaRows(rows);
}

/**
 * Publishing Media Picker Query.
 * Returns media assets eligible for editorial publications (`PUBLICATION_ONLY` + `GALLERY_AND_PUBLICATION`).
 */
export async function listMediaEligibleForPublication(
  serviceUnitId?: string
): Promise<MediaAssetDTO[]> {
  const rows = await findPublicEligibleMediaAssets(serviceUnitId, {
    forPublication: true,
  });
  return mapEligibleMediaRows(rows);
}

export async function countUnreviewedMediaForDashboard(
  user: SessionUser | null | undefined
): Promise<number> {
  const authz = authorizeReadMedia(user);
  if (!authz.success) return 0;

  const serviceUnitIds = Array.from(
    new Set((user?.memberships ?? []).map((m) => m.serviceUnitId))
  );
  if (serviceUnitIds.length === 0) return 0;

  return countUnreviewedMediaByUnitIds(serviceUnitIds);
}

export async function archiveMediaAsset(
  user: SessionUser | null | undefined,
  rawInput: unknown
): Promise<ActionResult<{ mediaId: string }>> {
  const parsed = archiveMediaAssetSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_FAILED",
      parsed.error.issues[0]?.message ??
        getHumanErrorMessage("VALIDATION_FAILED")
    );
  }

  const asset = await findMediaAssetById(parsed.data.mediaId);
  if (!asset) {
    return fail("RESOURCE_NOT_FOUND", "Dokumentasi tidak ditemukan.");
  }

  const authz = authorizeArchiveMediaAsset(
    user,
    asset.serviceUnitId,
    asset.createdBy
  );
  if (!authz.success) return authz;

  const archived = await softArchiveMediaAssetById({
    mediaId: asset.id,
    actorId: user?.id ?? "",
  });
  if (!archived) {
    return fail("RESOURCE_NOT_FOUND", "Dokumentasi sudah diarsipkan.");
  }

  await recordAuditLog({
    organizationId: asset.organizationId,
    serviceUnitId: asset.serviceUnitId,
    actorId: user?.id ?? null,
    action: "MediaArchived",
    entityType: "media_asset",
    entityId: asset.id,
    description: `Mengarsipkan dokumentasi "${asset.title}" dan menariknya dari kanal publik.`,
    metadata: {
      filePath: asset.filePath,
      previousEligibleForPublic: asset.eligibleForPublic,
    },
  });

  return ok({ mediaId: archived.id });
}

export async function getMediaWorkspaceSummary(
  user: SessionUser | null | undefined
): Promise<MediaWorkspaceSummaryDTO> {
  const authz = authorizeReadMedia(user);
  if (!authz.success) {
    return { totalCount: 0, unreviewedCount: 0, eligibleCount: 0 };
  }

  const serviceUnitIds = Array.from(
    new Set((user?.memberships ?? []).map((m) => m.serviceUnitId))
  );
  if (serviceUnitIds.length === 0) {
    return { totalCount: 0, unreviewedCount: 0, eligibleCount: 0 };
  }

  return summarizeMediaAssetsByUnitIds(serviceUnitIds);
}

