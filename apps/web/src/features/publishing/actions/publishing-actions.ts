"use server";

import { revalidatePath } from "next/cache";
import {
  confirmMediaUpload,
  createMediaUploadUrl,
  type CreateUploadUrlResultDTO,
  type MediaAssetDTO,
} from "@/features/media";
import type { PublicationStatus } from "@/lib/status";
import { getCurrentSession } from "@/server/auth/session";
import type { ActionResult } from "@/server/contracts/result";
import {
  createPublicationDraft,
  transitionPublicationStatus,
  updatePublicationDraft,
} from "../services/publishing-service";
import type { PublicationDTO } from "../types/publishing-types";

/**
 * Thin Server Actions for Publishing Domain (09 §6–8).
 */
export async function createPublicationDraftAction(
  payload: unknown
): Promise<ActionResult<PublicationDTO>> {
  const session = await getCurrentSession();
  const result = await createPublicationDraft(session, payload);
  if (result.success) {
    revalidatePath("/workspace/publishing");
    revalidatePath("/workspace");
    revalidatePath("/");
    revalidatePath("/kabar");
    if (result.data.slug) {
      revalidatePath(`/kabar/${result.data.slug}`);
    }
  }
  return result;
}

export async function updatePublicationDraftAction(
  payload: unknown
): Promise<ActionResult<PublicationDTO>> {
  const session = await getCurrentSession();
  const result = await updatePublicationDraft(session, payload);
  if (result.success) {
    revalidatePath("/workspace/publishing");
    revalidatePath("/workspace");
    revalidatePath("/");
    revalidatePath("/kabar");
    if (result.data.slug) {
      revalidatePath(`/kabar/${result.data.slug}`);
    }
  }
  return result;
}

export async function transitionPublicationStatusAction(
  payload: unknown
): Promise<
  ActionResult<{
    publicationId: string;
    previousStatus: PublicationStatus;
    newStatus: PublicationStatus;
    publishedAt: string | null;
    slug?: string;
  }>
> {
  const session = await getCurrentSession();
  const result = await transitionPublicationStatus(session, payload);
  if (result.success) {
    revalidatePath("/workspace/publishing");
    revalidatePath("/workspace");
    revalidatePath("/");
    revalidatePath("/kabar");
    if (result.data.slug) {
      revalidatePath(`/kabar/${result.data.slug}`);
    }
  }
  return result;
}

export async function createPublishingMediaUploadUrlAction(
  payload: unknown
): Promise<ActionResult<CreateUploadUrlResultDTO>> {
  const session = await getCurrentSession();
  return createMediaUploadUrl(session, payload);
}

export async function confirmPublishingMediaUploadAction(
  payload: unknown
): Promise<ActionResult<MediaAssetDTO>> {
  const session = await getCurrentSession();
  const result = await confirmMediaUpload(session, payload);
  if (result.success) {
    revalidatePath("/workspace/publishing");
    revalidatePath("/workspace");
  }
  return result;
}
