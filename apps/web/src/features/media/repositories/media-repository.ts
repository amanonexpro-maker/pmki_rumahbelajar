import { and, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { mediaAssets } from "@/db/schema";
import type {
  MediaCategoryCode,
  MediaPublicScopeCode,
} from "../types/media-types";

/**
 * Media Domain Repository (11 §15, §24).
 * STRICT BOUNDARY: Only queries `media_assets`. Never queries `consents`, `students`, or `publications`.
 */
export async function findMediaAssetById(mediaId: string) {
  const [row] = await db
    .select()
    .from(mediaAssets)
    .where(and(eq(mediaAssets.id, mediaId), isNull(mediaAssets.archivedAt)))
    .limit(1);
  return row ?? null;
}

export async function findMediaAssetByFilePath(
  serviceUnitId: string,
  filePath: string
) {
  const [row] = await db
    .select()
    .from(mediaAssets)
    .where(
      and(
        eq(mediaAssets.serviceUnitId, serviceUnitId),
        eq(mediaAssets.filePath, filePath),
        isNull(mediaAssets.archivedAt)
      )
    )
    .limit(1);
  return row ?? null;
}

export async function findMediaAssetsByUnitIds(params: {
  serviceUnitIds: string[];
  category?: string;
  eligibility?: string;
}) {
  if (params.serviceUnitIds.length === 0) return [];
  const conditions = [
    inArray(mediaAssets.serviceUnitId, params.serviceUnitIds),
    isNull(mediaAssets.archivedAt),
  ];

  if (params.category && params.category !== "ALL") {
    conditions.push(
      eq(mediaAssets.category, params.category as MediaCategoryCode)
    );
  }

  if (params.eligibility === "PUBLIC") {
    conditions.push(eq(mediaAssets.privacyReviewed, true));
    conditions.push(eq(mediaAssets.eligibleForPublic, true));
  } else if (params.eligibility === "GALLERY_AND_PUBLICATION") {
    conditions.push(eq(mediaAssets.privacyReviewed, true));
    conditions.push(eq(mediaAssets.publicScope, "GALLERY_AND_PUBLICATION"));
  } else if (params.eligibility === "PUBLICATION_ONLY") {
    conditions.push(eq(mediaAssets.privacyReviewed, true));
    conditions.push(eq(mediaAssets.publicScope, "PUBLICATION_ONLY"));
  } else if (params.eligibility === "UNREVIEWED") {
    conditions.push(eq(mediaAssets.privacyReviewed, false));
  } else if (params.eligibility === "INTERNAL") {
    conditions.push(eq(mediaAssets.privacyReviewed, true));
    conditions.push(eq(mediaAssets.publicScope, "INTERNAL"));
  }

  return db
    .select()
    .from(mediaAssets)
    .where(and(...conditions))
    .orderBy(desc(mediaAssets.createdAt));
}

export async function findPublicEligibleMediaAssets(
  serviceUnitId?: string,
  options?: { forPublication?: boolean }
) {
  const conditions = [
    eq(mediaAssets.privacyReviewed, true),
    eq(mediaAssets.eligibleForPublic, true),
    options?.forPublication
      ? inArray(mediaAssets.publicScope, [
        "PUBLICATION_ONLY",
        "GALLERY_AND_PUBLICATION",
      ])
      : eq(mediaAssets.publicScope, "GALLERY_AND_PUBLICATION"),
    isNull(mediaAssets.archivedAt),
  ];
  if (serviceUnitId) {
    conditions.push(eq(mediaAssets.serviceUnitId, serviceUnitId));
  }

  return db
    .select()
    .from(mediaAssets)
    .where(and(...conditions))
    .orderBy(desc(mediaAssets.capturedDate), desc(mediaAssets.createdAt));
}

export async function insertMediaAsset(params: {
  organizationId: string;
  serviceUnitId: string;
  title: string;
  description?: string | null;
  filePath: string;
  mimeType: string;
  fileSize: number;
  category: MediaCategoryCode;
  capturedDate?: string | null;
  subjectStudentIds?: string[];
  actorId: string;
}) {
  const [inserted] = await db
    .insert(mediaAssets)
    .values({
      organizationId: params.organizationId,
      serviceUnitId: params.serviceUnitId,
      title: params.title,
      description: params.description ?? null,
      filePath: params.filePath,
      mimeType: params.mimeType,
      fileSize: params.fileSize,
      category: params.category,
      privacyReviewed: false,
      eligibleForPublic: false,
      capturedDate: params.capturedDate ?? null,
      publicScope: "INTERNAL",
      subjectStudentIds: params.subjectStudentIds ?? [],
      createdBy: params.actorId,
      updatedBy: params.actorId,
    })
    .returning();
  return inserted;
}

export async function updateMediaAssetPrivacyStatus(params: {
  mediaId: string;
  privacyReviewed: boolean;
  eligibleForPublic: boolean;
  publicScope?: MediaPublicScopeCode;
  reviewerId: string | null;
  title?: string;
  description?: string | null;
  category?: MediaCategoryCode;
  capturedDate?: string | null;
  subjectStudentIds?: string[];
}) {
  const resolvedScope: MediaPublicScopeCode =
    params.publicScope ??
    (params.eligibleForPublic ? "GALLERY_AND_PUBLICATION" : "INTERNAL");

  const [updated] = await db
    .update(mediaAssets)
    .set({
      privacyReviewed: params.privacyReviewed,
      eligibleForPublic: resolvedScope !== "INTERNAL",
      publicScope: resolvedScope,
      reviewedBy: params.reviewerId,
      reviewedAt: params.privacyReviewed ? new Date() : null,
      ...(params.title !== undefined ? { title: params.title } : {}),
      ...(params.description !== undefined
        ? { description: params.description }
        : {}),
      ...(params.category !== undefined ? { category: params.category } : {}),
      ...(params.capturedDate !== undefined
        ? { capturedDate: params.capturedDate }
        : {}),
      ...(params.subjectStudentIds !== undefined
        ? { subjectStudentIds: params.subjectStudentIds }
        : {}),
      updatedAt: new Date(),
      updatedBy: params.reviewerId,
    })
    .where(eq(mediaAssets.id, params.mediaId))
    .returning();
  return updated ?? null;
}

export async function softArchiveMediaAssetById(params: {
  mediaId: string;
  actorId: string;
}) {
  const now = new Date();
  const [archived] = await db
    .update(mediaAssets)
    .set({
      eligibleForPublic: false,
      publicScope: "INTERNAL",
      archivedAt: now,
      archivedBy: params.actorId,
      updatedAt: now,
      updatedBy: params.actorId,
    })
    .where(and(eq(mediaAssets.id, params.mediaId), isNull(mediaAssets.archivedAt)))
    .returning();
  return archived ?? null;
}

export async function summarizeMediaAssetsByUnitIds(
  serviceUnitIds: string[]
): Promise<{
  totalCount: number;
  unreviewedCount: number;
  eligibleCount: number;
}> {
  if (serviceUnitIds.length === 0) {
    return { totalCount: 0, unreviewedCount: 0, eligibleCount: 0 };
  }
  const rows = await db
    .select({
      privacyReviewed: mediaAssets.privacyReviewed,
      eligibleForPublic: mediaAssets.eligibleForPublic,
    })
    .from(mediaAssets)
    .where(
      and(
        inArray(mediaAssets.serviceUnitId, serviceUnitIds),
        isNull(mediaAssets.archivedAt)
      )
    );

  let unreviewedCount = 0;
  let eligibleCount = 0;
  for (const row of rows) {
    if (!row.privacyReviewed) unreviewedCount += 1;
    if (row.privacyReviewed && row.eligibleForPublic) eligibleCount += 1;
  }

  return {
    totalCount: rows.length,
    unreviewedCount,
    eligibleCount,
  };
}

export async function countUnreviewedMediaByUnitIds(
  serviceUnitIds: string[]
): Promise<number> {
  if (serviceUnitIds.length === 0) return 0;
  const [row] = await db
    .select({ total: count() })
    .from(mediaAssets)
    .where(
      and(
        inArray(mediaAssets.serviceUnitId, serviceUnitIds),
        eq(mediaAssets.privacyReviewed, false),
        isNull(mediaAssets.archivedAt)
      )
    );
  return Number(row?.total ?? 0);
}

