import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/server/auth/session";

const {
  mockFindMediaAssetById,
  mockFindPublicEligibleMediaAssets,
  mockUpdateMediaAssetPrivacyStatus,
  mockSoftArchiveMediaAssetById,
  mockSummarizeMediaAssetsByUnitIds,
  mockVerifyAllStudentsHavePhotoVideoConsent,
  mockRecordAuditLog,
} = vi.hoisted(() => ({
  mockFindMediaAssetById: vi.fn(),
  mockFindPublicEligibleMediaAssets: vi.fn(),
  mockUpdateMediaAssetPrivacyStatus: vi.fn(),
  mockSoftArchiveMediaAssetById: vi.fn(),
  mockSummarizeMediaAssetsByUnitIds: vi.fn(),
  mockVerifyAllStudentsHavePhotoVideoConsent: vi.fn(),
  mockRecordAuditLog: vi.fn(),
}));

vi.mock("./repositories/media-repository", () => ({
  findMediaAssetById: mockFindMediaAssetById,
  findMediaAssetByFilePath: vi.fn(),
  findMediaAssetsByUnitIds: vi.fn(),
  findPublicEligibleMediaAssets: mockFindPublicEligibleMediaAssets,
  insertMediaAsset: vi.fn(),
  updateMediaAssetPrivacyStatus: mockUpdateMediaAssetPrivacyStatus,
  softArchiveMediaAssetById: mockSoftArchiveMediaAssetById,
  summarizeMediaAssetsByUnitIds: mockSummarizeMediaAssetsByUnitIds,
  countUnreviewedMediaByUnitIds: vi.fn(),
}));

vi.mock("@/features/audit", () => ({
  recordAuditLog: mockRecordAuditLog,
}));

vi.mock("@/features/consent", () => ({
  verifyAllStudentsHavePhotoVideoConsent:
    mockVerifyAllStudentsHavePhotoVideoConsent,
}));

vi.mock("@/features/identity", () => ({
  getUserNamesByIds: vi.fn().mockResolvedValue(new Map()),
}));

import {
  archiveMediaAsset,
  getMediaWorkspaceSummary,
  isMediaAssetEligibleForPublic,
  listMediaEligibleForPublication,
  listPublicGalleryMedia,
  reviewMediaAssetPrivacy,
} from "./services/media-service";

const ORG_ID = "01950000-0000-7000-8000-000000000001";
const UNIT_ID = "01950000-0000-7000-8000-000000000010";
const MEDIA_ID = "01950000-0000-7000-8000-000000000400";

const uploaderUser: SessionUser = {
  id: "uploader-1",
  email: "pengajar@pmki.org",
  name: "Pengajar",
  roles: ["TEACHER"],
  permissions: ["media.read", "media.create"],
  memberships: [{ organizationId: ORG_ID, serviceUnitId: UNIT_ID }],
};

const otherUploaderUser: SessionUser = {
  id: "uploader-2",
  email: "pengajar2@pmki.org",
  name: "Pengajar Lain",
  roles: ["TEACHER"],
  permissions: ["media.read", "media.create"],
  memberships: [{ organizationId: ORG_ID, serviceUnitId: UNIT_ID }],
};

const reviewerUser: SessionUser = {
  id: "reviewer-1",
  email: "peninjau@pmki.org",
  name: "Peninjau",
  roles: ["REVIEWER"],
  permissions: ["media.read", "media.review"],
  memberships: [{ organizationId: ORG_ID, serviceUnitId: UNIT_ID }],
};

function makeMediaRow() {
  return {
    id: MEDIA_ID,
    organizationId: ORG_ID,
    serviceUnitId: UNIT_ID,
    title: "Foto Kegiatan Salah Unggah",
    filePath: "units/test/sample.jpg",
    eligibleForPublic: false,
    privacyReviewed: false,
    createdBy: uploaderUser.id,
  };
}

describe("Media Service — Soft-Archive & Unfiltered Workspace Summary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("allows uploader to soft-archive their own media asset and logs MediaArchived", async () => {
    mockFindMediaAssetById.mockResolvedValue(makeMediaRow());
    mockSoftArchiveMediaAssetById.mockResolvedValue({ id: MEDIA_ID });

    const res = await archiveMediaAsset(uploaderUser, { mediaId: MEDIA_ID });

    expect(res.success).toBe(true);
    expect(mockSoftArchiveMediaAssetById).toHaveBeenCalledWith({
      mediaId: MEDIA_ID,
      actorId: uploaderUser.id,
    });
    expect(mockRecordAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "MediaArchived",
        entityId: MEDIA_ID,
      })
    );
  });

  it("allows reviewer to soft-archive another user's media asset", async () => {
    mockFindMediaAssetById.mockResolvedValue(makeMediaRow());
    mockSoftArchiveMediaAssetById.mockResolvedValue({ id: MEDIA_ID });

    const res = await archiveMediaAsset(reviewerUser, { mediaId: MEDIA_ID });
    expect(res.success).toBe(true);
  });

  it("denies another uploader who lacks media.review from archiving someone else's upload", async () => {
    mockFindMediaAssetById.mockResolvedValue(makeMediaRow());

    const res = await archiveMediaAsset(otherUploaderUser, {
      mediaId: MEDIA_ID,
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.code).toBe("PERMISSION_DENIED");
    }
    expect(mockSoftArchiveMediaAssetById).not.toHaveBeenCalled();
  });

  it("returns unfiltered summary totals for authorized users", async () => {
    mockSummarizeMediaAssetsByUnitIds.mockResolvedValue({
      totalCount: 18,
      unreviewedCount: 5,
      eligibleCount: 10,
    });

    const summary = await getMediaWorkspaceSummary(reviewerUser);
    expect(summary).toEqual({
      totalCount: 18,
      unreviewedCount: 5,
      eligibleCount: 10,
    });
  });

  it("auto-demotes and hides media asset when persisted subjectStudentIds consent is revoked", async () => {
    const STUDENT_ID = "01950000-0000-7000-8000-000000000999";
    const publicAssetWithStudent = {
      ...makeMediaRow(),
      privacyReviewed: true,
      eligibleForPublic: true,
      reviewedBy: reviewerUser.id,
      reviewedAt: new Date("2026-11-28T10:00:00Z"),
      capturedDate: "2026-11-28",
      category: "KEGIATAN",
      description: null,
      mimeType: "image/jpeg",
      fileSize: 1024,
      createdAt: new Date("2026-11-28T09:00:00Z"),
      subjectStudentIds: [STUDENT_ID],
    };

    mockFindMediaAssetById.mockResolvedValue(publicAssetWithStudent);
    mockFindPublicEligibleMediaAssets.mockResolvedValue([
      publicAssetWithStudent,
    ]);
    mockVerifyAllStudentsHavePhotoVideoConsent.mockResolvedValue({
      allowed: false,
      blockedStudentIds: [STUDENT_ID],
    });

    const eligible = await isMediaAssetEligibleForPublic(MEDIA_ID);
    expect(eligible).toBe(false);
    expect(mockUpdateMediaAssetPrivacyStatus).toHaveBeenCalledWith(
      expect.objectContaining({
        mediaId: MEDIA_ID,
        eligibleForPublic: false,
      })
    );

    const gallery = await listPublicGalleryMedia(UNIT_ID);
    expect(gallery).toHaveLength(0);
  });

  it("allows reviewer to edit metadata alongside publicScope and separates gallery vs publication-only queries", async () => {
    const rawRow = {
      ...makeMediaRow(),
      category: "KEGIATAN",
      description: "Keterangan awal",
      capturedDate: "2026-11-28",
      mimeType: "image/jpeg",
      fileSize: 2048,
      createdAt: new Date("2026-11-28T09:00:00Z"),
      reviewedAt: new Date("2026-11-28T10:00:00Z"),
      reviewedBy: reviewerUser.id,
      subjectStudentIds: [],
    };
    mockFindMediaAssetById.mockResolvedValueOnce(rawRow);
    mockUpdateMediaAssetPrivacyStatus.mockResolvedValueOnce({
      ...rawRow,
      title: "Judul Tersamar Baru",
      privacyReviewed: true,
      eligibleForPublic: true,
      publicScope: "PUBLICATION_ONLY",
    });

    const reviewRes = await reviewMediaAssetPrivacy(reviewerUser, {
      mediaId: MEDIA_ID,
      publicScope: "PUBLICATION_ONLY",
      title: "Judul Tersamar Baru",
      description: "Keterangan sudah disamarkan",
      category: "ACARA",
    });

    expect(reviewRes.success).toBe(true);
    if (reviewRes.success) {
      expect(reviewRes.data.publicScope).toBe("PUBLICATION_ONLY");
    }
    expect(mockUpdateMediaAssetPrivacyStatus).toHaveBeenCalledWith(
      expect.objectContaining({
        mediaId: MEDIA_ID,
        publicScope: "PUBLICATION_ONLY",
        title: "Judul Tersamar Baru",
        category: "ACARA",
      })
    );

    mockFindPublicEligibleMediaAssets.mockResolvedValueOnce([
      {
        ...rawRow,
        title: "Judul Tersamar Baru",
        privacyReviewed: true,
        eligibleForPublic: true,
        publicScope: "PUBLICATION_ONLY",
      },
    ]);
    const pubMedia = await listMediaEligibleForPublication(UNIT_ID);
    expect(pubMedia).toHaveLength(1);
    expect(mockFindPublicEligibleMediaAssets).toHaveBeenCalledWith(UNIT_ID, {
      forPublication: true,
    });
  });
});

