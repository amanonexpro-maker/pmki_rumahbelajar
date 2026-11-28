import type { PublicationStatus } from "@/lib/status";

export type PublicationCategoryCode =
  | "BERITA"
  | "AGENDA"
  | "PENGUMUMAN"
  | "ARTIKEL";

export const PUBLICATION_CATEGORY_LABELS: Record<
  PublicationCategoryCode,
  string
> = {
  BERITA: "Berita kegiatan",
  AGENDA: "Agenda pelayanan",
  PENGUMUMAN: "Pengumuman resmi",
  ARTIKEL: "Artikel literasi",
};

export interface PublicationAttachmentDTO {
  mediaId: string;
  caption: string | null;
  sortOrder: number;
  signedUrl: string | null;
  isEligible?: boolean;
}

export interface PublicationDTO {
  id: string;
  organizationId: string;
  serviceUnitId: string;
  title: string;
  slug: string;
  category: PublicationCategoryCode;
  categoryLabel: string;
  excerpt: string | null;
  content: string;
  coverMediaId: string | null;
  coverSignedUrl: string | null;
  attachments?: PublicationAttachmentDTO[];
  status: PublicationStatus;
  publishedAt: string | null;
  eventDate: string | null;
  eventLocation: string | null;
  authorId: string | null;
  authorName?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublishingWorkspaceSummaryDTO {
  totalCount: number;
  reviewCount: number;
  publishedCount: number;
}

