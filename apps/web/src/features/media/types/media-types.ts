export type MediaCategoryCode =
  | "KEGIATAN"
  | "ACARA"
  | "FASILITAS"
  | "PENGURUS";

export type MediaPublicScopeCode =
  | "INTERNAL"
  | "PUBLICATION_ONLY"
  | "GALLERY_AND_PUBLICATION";

export const MEDIA_PUBLIC_SCOPE_LABELS: Record<MediaPublicScopeCode, string> = {
  INTERNAL: "Hanya arsip internal",
  PUBLICATION_ONLY: "Hanya untuk Publikasi",
  GALLERY_AND_PUBLICATION: "Galeri & Publikasi",
};

export const MEDIA_CATEGORY_LABELS: Record<MediaCategoryCode, string> = {
  KEGIATAN: "Kegiatan belajar",
  ACARA: "Dokumentasi acara",
  FASILITAS: "Sarana & fasilitas",
  PENGURUS: "Pengurus & pengajar",
};

export interface CreateUploadUrlResultDTO {
  filePath: string;
  signedUrl: string;
  token: string;
  bucket: string;
}

export interface MediaAssetDTO {
  id: string;
  organizationId: string;
  serviceUnitId: string;
  title: string;
  description: string | null;
  filePath: string;
  mimeType: string | null;
  fileSize: number | null;
  category: MediaCategoryCode;
  categoryLabel: string;
  privacyReviewed: boolean;
  eligibleForPublic: boolean;
  publicScope?: MediaPublicScopeCode;
  reviewedBy: string | null;
  reviewedByName?: string | null;
  reviewedAt: string | null;
  capturedDate: string | null;
  uploadedBy: string | null;
  uploadedByName?: string | null;
  subjectStudentIds?: string[];
  createdAt: string;
  signedReadUrl: string | null;
  signedUrlTtlSeconds: number | null;
}

export interface MediaStudentOptionDTO {
  id: string;
  fullName: string;
  registrationNumber: string;
}

export interface MediaWorkspaceSummaryDTO {
  totalCount: number;
  unreviewedCount: number;
  eligibleCount: number;
}

