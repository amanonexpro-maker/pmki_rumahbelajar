import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/server/auth/session";

const mocks = vi.hoisted(() => ({
  recordDomainAuditEvent: vi.fn(),
  getStudentSummariesByIds: vi.fn(),
  findConsentsByServiceUnitIds: vi.fn(),
  findConsentById: vi.fn(),
  findLatestConsentByStudentId: vi.fn(),
  updateConsentRecordById: vi.fn(),
}));

vi.mock("@/features/audit", () => ({
  recordDomainAuditEvent: mocks.recordDomainAuditEvent,
}));

vi.mock("@/features/students", () => ({
  getStudentSummariesByIds: mocks.getStudentSummariesByIds,
}));

vi.mock("./repositories/consent-repository", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("./repositories/consent-repository")>();
  return {
    ...actual,
    findConsentsByServiceUnitIds: mocks.findConsentsByServiceUnitIds,
    findConsentById: mocks.findConsentById,
    findLatestConsentByStudentId: mocks.findLatestConsentByStudentId,
    updateConsentRecordById: mocks.updateConsentRecordById,
  };
});

import {
  listConsentsForWorkspace,
  updateStudentConsent,
  verifyAllStudentsHavePhotoVideoConsent,
} from "./services/consent-service";

const ORG_ID = "01950000-0000-7000-8000-000000000001";
const UNIT_ID = "01950000-0000-7000-8000-000000000010";
const CONSENT_ID = "01950000-0000-7000-8000-000000000077";

const reviewerSession: SessionUser = {
  id: "reviewer-1",
  email: "peninjau.privasi@pmki.org",
  name: "Clara Novita",
  roles: ["REVIEWER"],
  // REVIEWER intentionally has consent.read + consent.review WITHOUT student.read
  permissions: ["consent.read", "consent.review"],
  memberships: [{ organizationId: ORG_ID, serviceUnitId: UNIT_ID }],
};

describe("Consent Service — >50 Student Scale, Reviewer Access, Unfiltered Summary & Revocation Audit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("maps >60 students cleanly for REVIEWER (without student.read) and preserves unfiltered summary totals", async () => {
    const now = new Date("2026-11-28T10:00:00Z");
    const rows = Array.from({ length: 65 }, (_, i) => ({
      id: `consent-${i + 1}`,
      organizationId: ORG_ID,
      serviceUnitId: UNIT_ID,
      studentId: `student-${i + 1}`,
      guardianId: `guardian-${i + 1}`,
      personalDataConsent: i === 64 ? "REVOKED" : "GRANTED",
      photoVideoConsent: i < 40 ? "GRANTED" : i === 64 ? "REVOKED" : "DENIED",
      notes: `Bukti fisik #${i + 1}`,
      effectiveAt: now,
      revokedAt: i === 64 ? now : null,
      updatedAt: now,
    }));

    mocks.findConsentsByServiceUnitIds.mockResolvedValueOnce(rows);
    mocks.getStudentSummariesByIds.mockResolvedValueOnce(
      rows.map((r, i) => ({
        id: r.studentId,
        fullName: `Peserta Ke-${i + 1}`,
        registrationNumber: `RBGA-2026-${String(i + 1).padStart(3, "0")}`,
        educationLevelLabel: "SD",
      }))
    );

    const res = await listConsentsForWorkspace(reviewerSession, {
      personalDataStatus: "REVOKED",
    });

    expect(res.success).toBe(true);
    if (!res.success) return;
    // Filtered list returns only student #65 (proving >50 scale works!)
    expect(res.data.items).toHaveLength(1);
    expect(res.data.items[0]?.studentFullName).toBe("Peserta Ke-65");
    expect(res.data.items[0]?.notes).toBe("Bukti fisik #65");
    // Summary still reflects ALL 65 unit records before filtering!
    expect(res.data.summary).toEqual({
      totalCount: 65,
      photoGrantedCount: 40,
      personalDataRevokedCount: 1,
      revokedCount: 1,
    });
  });

  it("blocks photo/video verification if any tagged student has DENIED or REVOKED photo consent", async () => {
    mocks.findLatestConsentByStudentId
      .mockResolvedValueOnce({ photoVideoConsent: "GRANTED" })
      .mockResolvedValueOnce({ photoVideoConsent: "REVOKED" })
      .mockResolvedValueOnce({ photoVideoConsent: "DENIED" });

    const check = await verifyAllStudentsHavePhotoVideoConsent([
      "s-1",
      "s-2",
      "s-3",
    ]);
    expect(check.allowed).toBe(false);
    expect(check.blockedStudentIds).toEqual(["s-2", "s-3"]);
  });

  it("emits ConsentUpdated audit event on valid revocation update", async () => {
    const now = new Date("2026-11-28T10:00:00Z");
    mocks.findConsentById.mockResolvedValueOnce({
      id: CONSENT_ID,
      organizationId: ORG_ID,
      serviceUnitId: UNIT_ID,
      studentId: "student-1",
      personalDataConsent: "GRANTED",
      photoVideoConsent: "GRANTED",
      notes: "Formulir awal ditandatangani",
    });
    mocks.updateConsentRecordById.mockResolvedValueOnce({
      id: CONSENT_ID,
      studentId: "student-1",
      personalDataConsent: "GRANTED",
      photoVideoConsent: "REVOKED",
      revokedAt: now,
    });

    const res = await updateStudentConsent(reviewerSession, {
      consentId: CONSENT_ID,
      personalDataConsent: "GRANTED",
      photoVideoConsent: "REVOKED",
      notes: "Permintaan tertulis orang tua untuk menarik izin foto.",
    });

    expect(res.success).toBe(true);
    expect(mocks.recordDomainAuditEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "ConsentUpdated",
        entityId: CONSENT_ID,
      })
    );
  });
});

