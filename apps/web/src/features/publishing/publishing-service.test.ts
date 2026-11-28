import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/server/auth/session";

const {
  mockFindPublicationById,
  mockFindPublicationsByUnitIds,
  mockFindPublicationAttachmentsByPublicationIds,
  mockUpdatePublicationContentById,
  mockUpdatePublicationStatusById,
  mockGetSignedMediaReadUrl,
  mockIsMediaAssetEligibleForPublic,
  mockEnsureMediaAssetApprovedForPublication,
  mockRecordAuditLog,
  mockRecordDomainAuditEvent,
} = vi.hoisted(() => ({
  mockFindPublicationById: vi.fn(),
  mockFindPublicationsByUnitIds: vi.fn(),
  mockFindPublicationAttachmentsByPublicationIds: vi.fn(),
  mockUpdatePublicationContentById: vi.fn(),
  mockUpdatePublicationStatusById: vi.fn(),
  mockGetSignedMediaReadUrl: vi.fn(),
  mockIsMediaAssetEligibleForPublic: vi.fn(),
  mockEnsureMediaAssetApprovedForPublication: vi.fn(),
  mockRecordAuditLog: vi.fn(),
  mockRecordDomainAuditEvent: vi.fn(),
}));

vi.mock("./repositories/publishing-repository", () => ({
  findPublicationById: mockFindPublicationById,
  findPublicationBySlug: vi.fn(),
  findPublicationsByUnitIds: mockFindPublicationsByUnitIds,
  findPublishedPublicPosts: vi.fn(),
  findPublicationAttachmentsByPublicationIds:
    mockFindPublicationAttachmentsByPublicationIds,
  replacePublicationAttachments: vi.fn().mockResolvedValue(undefined),
  insertPublication: vi.fn(),
  updatePublicationContentById: mockUpdatePublicationContentById,
  updatePublicationStatusById: mockUpdatePublicationStatusById,
  countAwaitingPublicationsByUnitIds: vi.fn(),
}));

vi.mock("@/features/media", () => ({
  getSignedMediaReadUrl: mockGetSignedMediaReadUrl,
  isMediaAssetEligibleForPublic: mockIsMediaAssetEligibleForPublic,
  ensureMediaAssetApprovedForPublication:
    mockEnsureMediaAssetApprovedForPublication,
}));

vi.mock("@/features/consent", () => ({
  verifyAllStudentsHavePhotoVideoConsent: vi.fn().mockResolvedValue({
    allowed: true,
    blockedStudentIds: [],
  }),
}));

vi.mock("@/features/audit", () => ({
  recordAuditLog: mockRecordAuditLog,
  recordDomainAuditEvent: mockRecordDomainAuditEvent,
}));

vi.mock("@/features/identity", () => ({
  getUserNamesByIds: vi
    .fn()
    .mockResolvedValue(new Map([["editor-1", "Ms. Lilian"]])),
}));

import {
  listPublicationsForWorkspace,
  transitionPublicationStatus,
  updatePublicationDraft,
} from "./services/publishing-service";

const ORG_ID = "01950000-0000-7000-8000-000000000001";
const UNIT_ID = "01950000-0000-7000-8000-000000000010";
const POST_ID = "01950000-0000-7000-8000-000000000200";
const MEDIA_ID = "01950000-0000-7000-8000-000000000300";

const editorUser: SessionUser = {
  id: "editor-1",
  email: "editor@pmki.org",
  name: "Editor PMKI",
  roles: ["EDITOR"],
  permissions: ["publication.read", "publication.create", "publication.update"],
  memberships: [{ organizationId: ORG_ID, serviceUnitId: UNIT_ID }],
};

const reviewerUser: SessionUser = {
  id: "reviewer-1",
  email: "reviewer@pmki.org",
  name: "Peninjau Privasi",
  roles: ["REVIEWER"],
  permissions: ["publication.read", "publication.review"],
  memberships: [{ organizationId: ORG_ID, serviceUnitId: UNIT_ID }],
};

const approverUser: SessionUser = {
  id: "approver-1",
  email: "approver@pmki.org",
  name: "Pejabat Penyetuju",
  roles: ["APPROVER"],
  permissions: ["publication.read", "publication.publish"],
  memberships: [{ organizationId: ORG_ID, serviceUnitId: UNIT_ID }],
};

function makePostRow(overrides: Record<string, unknown> = {}) {
  const now = new Date("2026-11-28T10:00:00Z");
  return {
    id: POST_ID,
    organizationId: ORG_ID,
    serviceUnitId: UNIT_ID,
    title: "Kegiatan Belajar Bersama",
    slug: "kegiatan-belajar-bersama-12345",
    category: "BERITA",
    excerpt: "Ringkasan kegiatan belajar.",
    content: "Isi lengkap kegiatan belajar bersama peserta didik di Griya Asih.",
    coverMediaId: MEDIA_ID,
    status: "DRAFT",
    publishedAt: null,
    eventDate: null,
    eventLocation: null,
    createdBy: editorUser.id,
    updatedBy: editorUser.id,
    createdAt: now,
    updatedAt: now,
    archivedAt: null,
    ...overrides,
  };
}

describe("Publishing Service — RBAC, Cover URL Fallback & Edit Draft", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFindPublicationAttachmentsByPublicationIds.mockResolvedValue([]);
  });

  it("allows APPROVER (with publication.publish only) to archive a PUBLISHED post", async () => {
    const publishedPost = makePostRow({
      status: "PUBLISHED",
      publishedAt: new Date("2026-11-27T10:00:00Z"),
    });
    mockFindPublicationById.mockResolvedValue(publishedPost);
    mockUpdatePublicationStatusById.mockResolvedValue({
      ...publishedPost,
      status: "ARCHIVED",
    });

    const res = await transitionPublicationStatus(approverUser, {
      publicationId: POST_ID,
      targetStatus: "ARCHIVED",
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.newStatus).toBe("ARCHIVED");
    }
    expect(mockRecordAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "PublicationStatusChanged",
        entityId: POST_ID,
      })
    );
  });

  it("allows REVIEWER (with publication.review only) to return PRIVACY_REVIEW post to DRAFT with notes", async () => {
    const reviewPost = makePostRow({ status: "PRIVACY_REVIEW" });
    mockFindPublicationById.mockResolvedValue(reviewPost);
    mockUpdatePublicationStatusById.mockResolvedValue({
      ...reviewPost,
      status: "DRAFT",
    });

    const res = await transitionPublicationStatus(reviewerUser, {
      publicationId: POST_ID,
      targetStatus: "DRAFT",
      notes: "Mohon samarkan nama lengkap peserta didik.",
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.newStatus).toBe("DRAFT");
    }
    expect(mockRecordAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        metadata: expect.objectContaining({
          notes: "Mohon samarkan nama lengkap peserta didik.",
        }),
      })
    );
  });

  it("falls back to public-eligible signed URL when APPROVER lacks media.read", async () => {
    mockFindPublicationsByUnitIds.mockResolvedValue([
      makePostRow({ status: "APPROVED" }),
    ]);
    mockGetSignedMediaReadUrl
      .mockResolvedValueOnce({
        success: false,
        error: { code: "PERMISSION_DENIED", message: "Tidak ada akses media." },
      })
      .mockResolvedValueOnce({
        success: true,
        data: { signedUrl: "https://cdn.local/public-cover.jpg", expiresIn: 3600 },
      });

    const res = await listPublicationsForWorkspace(approverUser);

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data[0]?.coverSignedUrl).toBe(
        "https://cdn.local/public-cover.jpg"
      );
    }
    expect(mockGetSignedMediaReadUrl).toHaveBeenCalledTimes(2);
    expect(mockGetSignedMediaReadUrl).toHaveBeenNthCalledWith(
      2,
      null,
      MEDIA_ID,
      { forPublicChannel: true }
    );
  });

  it("updates DRAFT publication content and blocks editing non-DRAFT posts", async () => {
    const draftPost = makePostRow({ status: "DRAFT" });
    mockFindPublicationById.mockResolvedValueOnce(draftPost);
    mockUpdatePublicationContentById.mockResolvedValueOnce({
      ...draftPost,
      title: "Judul Baru Setelah Revisi",
      content:
        "Naskah baru yang sudah diperbaiki sesuai masukan tinjauan privasi.",
    });

    const okRes = await updatePublicationDraft(editorUser, {
      publicationId: POST_ID,
      title: "Judul Baru Setelah Revisi",
      category: "BERITA",
      content:
        "Naskah baru yang sudah diperbaiki sesuai masukan tinjauan privasi.",
    });

    expect(okRes.success).toBe(true);
    if (okRes.success) {
      expect(okRes.data.title).toBe("Judul Baru Setelah Revisi");
    }
    expect(mockRecordAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "PublicationDraftUpdated",
        entityId: POST_ID,
      })
    );

    mockFindPublicationById.mockResolvedValueOnce(
      makePostRow({ status: "PUBLISHED" })
    );
    const conflictRes = await updatePublicationDraft(editorUser, {
      publicationId: POST_ID,
      title: "Mencoba Edit Yang Sudah Tayang",
      category: "BERITA",
      content: "Isi naskah yang tidak boleh diubah saat sudah tayang.",
    });

    expect(conflictRes.success).toBe(false);
    if (!conflictRes.success) {
      expect(conflictRes.error.code).toBe("RESOURCE_CONFLICT");
    }
  });
});

describe("Publishing Service — Attachment Gates, One-Pass Media Approval & Operational Sorting", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFindPublicationAttachmentsByPublicationIds.mockResolvedValue([]);
  });

  it("blocks APPROVING a publication if any attached photo fails public eligibility check", async () => {
    const ATT_MEDIA_ID = "01950000-0000-7000-8000-000000000901";
    mockFindPublicationById.mockResolvedValueOnce(
      makePostRow({ status: "PRIVACY_REVIEW", coverMediaId: null })
    );
    mockFindPublicationAttachmentsByPublicationIds.mockResolvedValueOnce([
      {
        id: "att-1",
        publicationId: POST_ID,
        mediaId: ATT_MEDIA_ID,
        caption: "Anak-anak membaca bersama",
        sortOrder: 0,
      },
    ]);
    mockIsMediaAssetEligibleForPublic.mockResolvedValueOnce(false);

    const res = await transitionPublicationStatus(reviewerUser, {
      publicationId: POST_ID,
      targetStatus: "APPROVED",
    });

    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.code).toBe("POLICY_DENIED");
    }
    expect(mockUpdatePublicationStatusById).not.toHaveBeenCalled();

    // One-pass review: passing explicit `mediaPublicScope` approves attached media into Dokumentasi
    mockFindPublicationById.mockResolvedValueOnce(
      makePostRow({ status: "PRIVACY_REVIEW", coverMediaId: ATT_MEDIA_ID })
    );
    mockFindPublicationAttachmentsByPublicationIds.mockResolvedValueOnce([]);
    mockEnsureMediaAssetApprovedForPublication.mockResolvedValueOnce({
      success: true,
      data: { mediaId: ATT_MEDIA_ID },
    });
    mockUpdatePublicationStatusById.mockResolvedValueOnce(
      makePostRow({ status: "APPROVED", coverMediaId: ATT_MEDIA_ID })
    );

    const onePassRes = await transitionPublicationStatus(reviewerUser, {
      publicationId: POST_ID,
      targetStatus: "APPROVED",
      mediaPublicScope: "GALLERY_AND_PUBLICATION",
    });
    expect(onePassRes.success).toBe(true);
    expect(mockEnsureMediaAssetApprovedForPublication).toHaveBeenCalledWith(
      reviewerUser,
      ATT_MEDIA_ID,
      "GALLERY_AND_PUBLICATION",
      undefined
    );
  });

  it("sorts workspace publications with unpublished/in-progress items before published items and resolves authorName", async () => {
    mockFindPublicationsByUnitIds.mockResolvedValueOnce([
      makePostRow({
        id: "post-published",
        title: "Sudah Tayang",
        status: "PUBLISHED",
        coverMediaId: null,
      }),
      makePostRow({
        id: "post-draft",
        title: "Masih Draft",
        status: "DRAFT",
        coverMediaId: null,
      }),
      makePostRow({
        id: "post-approved",
        title: "Siap Terbit",
        status: "APPROVED",
        coverMediaId: null,
      }),
    ]);

    const res = await listPublicationsForWorkspace(editorUser);
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.map((p) => p.id)).toEqual([
        "post-approved",
        "post-draft",
        "post-published",
      ]);
      expect(res.data[0]?.authorName).toBe("Ms. Lilian");
    }
  });
});

