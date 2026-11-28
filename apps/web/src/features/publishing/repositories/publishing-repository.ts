import { and, asc, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { publicationMedia, publications } from "@/db/schema";
import type { PublicationStatus } from "@/lib/status";
import type { PublicationCategoryCode } from "../types/publishing-types";

/**
 * Publishing Domain Repository (11 §17, §24).
 * STRICT BOUNDARY: Only queries `publications`. Never queries `media_assets`, `consents`, or `students`.
 */
export async function findPublicationById(publicationId: string) {
  const [row] = await db
    .select()
    .from(publications)
    .where(
      and(eq(publications.id, publicationId), isNull(publications.archivedAt))
    )
    .limit(1);
  return row ?? null;
}

export async function findPublicationBySlug(slug: string) {
  const [row] = await db
    .select()
    .from(publications)
    .where(and(eq(publications.slug, slug), isNull(publications.archivedAt)))
    .limit(1);
  return row ?? null;
}

export async function findPublicationsByUnitIds(params: {
  serviceUnitIds: string[];
  status?: string;
  category?: string;
}) {
  if (params.serviceUnitIds.length === 0) return [];
  const conditions = [
    inArray(publications.serviceUnitId, params.serviceUnitIds),
    isNull(publications.archivedAt),
  ];

  if (params.status && params.status !== "ALL") {
    if (params.status === "IN_REVIEW_OR_APPROVED") {
      conditions.push(
        inArray(publications.status, ["DRAFT", "PRIVACY_REVIEW", "APPROVED"])
      );
    } else {
      conditions.push(
        eq(publications.status, params.status as PublicationStatus)
      );
    }
  }
  if (params.category && params.category !== "ALL") {
    conditions.push(eq(publications.category, params.category));
  }

  return db
    .select()
    .from(publications)
    .where(and(...conditions))
    .orderBy(desc(publications.updatedAt), desc(publications.createdAt));
}

export async function findPublishedPublicPosts(serviceUnitId?: string) {
  const conditions = [
    eq(publications.status, "PUBLISHED"),
    isNull(publications.archivedAt),
  ];
  if (serviceUnitId) {
    conditions.push(eq(publications.serviceUnitId, serviceUnitId));
  }

  return db
    .select()
    .from(publications)
    .where(and(...conditions))
    .orderBy(desc(publications.publishedAt), desc(publications.createdAt));
}

export async function insertPublication(params: {
  organizationId: string;
  serviceUnitId: string;
  title: string;
  slug: string;
  category: PublicationCategoryCode;
  excerpt?: string | null;
  content: string;
  coverMediaId?: string | null;
  eventDate?: string | null;
  eventLocation?: string | null;
  actorId: string;
}) {
  const [inserted] = await db
    .insert(publications)
    .values({
      organizationId: params.organizationId,
      serviceUnitId: params.serviceUnitId,
      title: params.title,
      slug: params.slug,
      category: params.category,
      excerpt: params.excerpt ?? null,
      content: params.content,
      coverMediaId: params.coverMediaId ?? null,
      status: "DRAFT",
      eventDate: params.eventDate ?? null,
      eventLocation: params.eventLocation ?? null,
      createdBy: params.actorId,
      updatedBy: params.actorId,
    })
    .returning();
  return inserted;
}

export async function updatePublicationContentById(params: {
  publicationId: string;
  title: string;
  category: PublicationCategoryCode;
  excerpt: string | null;
  content: string;
  coverMediaId: string | null;
  eventDate?: string | null;
  eventLocation?: string | null;
  actorId: string;
}) {
  const [updated] = await db
    .update(publications)
    .set({
      title: params.title,
      category: params.category,
      excerpt: params.excerpt,
      content: params.content,
      coverMediaId: params.coverMediaId,
      ...(params.eventDate !== undefined
        ? { eventDate: params.eventDate }
        : {}),
      ...(params.eventLocation !== undefined
        ? { eventLocation: params.eventLocation }
        : {}),
      updatedAt: new Date(),
      updatedBy: params.actorId,
    })
    .where(
      and(
        eq(publications.id, params.publicationId),
        eq(publications.status, "DRAFT"),
        isNull(publications.archivedAt)
      )
    )
    .returning();
  return updated ?? null;
}

export async function updatePublicationStatusById(params: {
  publicationId: string;
  status: PublicationStatus;
  publishedAt?: Date | null;
  actorId: string;
}) {
  const [updated] = await db
    .update(publications)
    .set({
      status: params.status,
      ...(params.publishedAt !== undefined
        ? { publishedAt: params.publishedAt }
        : {}),
      updatedAt: new Date(),
      updatedBy: params.actorId,
    })
    .where(eq(publications.id, params.publicationId))
    .returning();
  return updated ?? null;
}

export async function findPublicationAttachmentsByPublicationIds(
  publicationIds: string[]
) {
  if (publicationIds.length === 0) return [];
  return db
    .select()
    .from(publicationMedia)
    .where(inArray(publicationMedia.publicationId, publicationIds))
    .orderBy(asc(publicationMedia.sortOrder), asc(publicationMedia.createdAt));
}

export async function replacePublicationAttachments(
  publicationId: string,
  attachments: Array<{ mediaId: string; caption: string | null; sortOrder: number }>
) {
  await db.transaction(async (tx) => {
    await tx
      .delete(publicationMedia)
      .where(eq(publicationMedia.publicationId, publicationId));

    if (attachments.length > 0) {
      await tx.insert(publicationMedia).values(
        attachments.map((att, idx) => ({
          publicationId,
          mediaId: att.mediaId,
          caption: att.caption,
          sortOrder: att.sortOrder ?? idx,
        }))
      );
    }
  });
}

export async function summarizePublicationsByUnitIds(
  serviceUnitIds: string[]
): Promise<{
  totalCount: number;
  reviewCount: number;
  publishedCount: number;
}> {
  if (serviceUnitIds.length === 0) {
    return { totalCount: 0, reviewCount: 0, publishedCount: 0 };
  }
  const rows = await db
    .select({ status: publications.status })
    .from(publications)
    .where(
      and(
        inArray(publications.serviceUnitId, serviceUnitIds),
        isNull(publications.archivedAt)
      )
    );

  let reviewCount = 0;
  let publishedCount = 0;
  for (const row of rows) {
    if (
      row.status === "DRAFT" ||
      row.status === "PRIVACY_REVIEW" ||
      row.status === "APPROVED"
    ) {
      reviewCount += 1;
    } else if (row.status === "PUBLISHED") {
      publishedCount += 1;
    }
  }

  return {
    totalCount: rows.length,
    reviewCount,
    publishedCount,
  };
}

export async function countAwaitingPublicationsByUnitIds(
  serviceUnitIds: string[]
): Promise<number> {
  if (serviceUnitIds.length === 0) return 0;
  const [row] = await db
    .select({ total: count() })
    .from(publications)
    .where(
      and(
        inArray(publications.serviceUnitId, serviceUnitIds),
        inArray(publications.status, ["DRAFT", "PRIVACY_REVIEW", "APPROVED"]),
        isNull(publications.archivedAt)
      )
    );
  return Number(row?.total ?? 0);
}

