import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/server/auth/session";

const {
  mockFindReportById,
  mockFindReportsByUnitIds,
  mockSummarizeReportsByUnitIds,
  mockFindWorkflowLogsByReportIds,
  mockUpdateReportDraftById,
  mockSoftArchiveReportDraftById,
  mockRecordAuditLog,
  mockRecordDomainAuditEvent,
} = vi.hoisted(() => ({
  mockFindReportById: vi.fn(),
  mockFindReportsByUnitIds: vi.fn(),
  mockSummarizeReportsByUnitIds: vi.fn(),
  mockFindWorkflowLogsByReportIds: vi.fn(),
  mockUpdateReportDraftById: vi.fn(),
  mockSoftArchiveReportDraftById: vi.fn(),
  mockRecordAuditLog: vi.fn(),
  mockRecordDomainAuditEvent: vi.fn(),
}));

vi.mock("./repositories/governance-repository", () => ({
  findReportById: mockFindReportById,
  findReportsByUnitIds: mockFindReportsByUnitIds,
  summarizeReportsByUnitIds: mockSummarizeReportsByUnitIds,
  findWorkflowLogsByReportIds: mockFindWorkflowLogsByReportIds,
  insertReportWithInitialLog: vi.fn(),
  updateReportDraftById: mockUpdateReportDraftById,
  softArchiveReportDraftById: mockSoftArchiveReportDraftById,
  updateReportStatusAndAppendWorkflowLog: vi.fn(),
}));

vi.mock("@/features/audit", () => ({
  recordAuditLog: mockRecordAuditLog,
  recordDomainAuditEvent: mockRecordDomainAuditEvent,
}));

vi.mock("@/features/identity", () => ({
  getUserNamesByIds: vi
    .fn()
    .mockResolvedValue(new Map([["creator-1", "Koordinator Program"]])),
}));

vi.mock("@/features/students", () => ({
  listStudentsForWorkspace: vi.fn(),
}));
vi.mock("@/features/attendance", () => ({
  listAttendanceSessionHistory: vi.fn(),
}));
vi.mock("@/features/development", () => ({
  listDevelopmentNotesForWorkspace: vi.fn(),
}));
vi.mock("@/features/publishing", () => ({
  createPublicationDraft: vi.fn(),
}));

import {
  archiveGovernanceReportDraft,
  getGovernanceOperationalMetrics,
  getGovernanceWorkspaceSummary,
  listGovernanceReportsForWorkspace,
  updateGovernanceReportDraft,
} from "./services/governance-service";
import { listAttendanceSessionHistory } from "@/features/attendance";
import { listDevelopmentNotesForWorkspace } from "@/features/development";
import { listStudentsForWorkspace } from "@/features/students";

const ORG_ID = "01950000-0000-7000-8000-000000000001";
const UNIT_ID = "01950000-0000-7000-8000-000000000010";
const REPORT_ID = "01950000-0000-7000-8000-000000000500";

const coordinatorUser: SessionUser = {
  id: "creator-1",
  email: "koordinator@pmki.org",
  name: "Koordinator Program",
  roles: ["PROGRAM_COORDINATOR"],
  permissions: ["report.read", "report.create"],
  memberships: [{ organizationId: ORG_ID, serviceUnitId: UNIT_ID }],
};

const stakeholderUser: SessionUser = {
  id: "stakeholder-1",
  email: "pemangku@pmki.org",
  name: "Pemangku Kepentingan",
  roles: ["STAKEHOLDER"],
  permissions: ["report.read"],
  memberships: [{ organizationId: ORG_ID, serviceUnitId: UNIT_ID }],
};

function makeReportRow(overrides: Record<string, unknown> = {}) {
  const now = new Date("2026-11-30T08:00:00Z");
  return {
    id: REPORT_ID,
    organizationId: ORG_ID,
    serviceUnitId: UNIT_ID,
    title: "Laporan Kegiatan Triwulan IV",
    reportType: "ACTIVITY",
    period: "Triwulan IV 2026",
    summary:
      "Ringkasan capaian pembelajaran peserta didik selama satu triwulan berjalan dengan sangat baik.",
    status: "DRAFT",
    classification: "INTERNAL",
    createdBy: coordinatorUser.id,
    updatedBy: coordinatorUser.id,
    createdAt: now,
    updatedAt: now,
    archivedAt: null,
    ...overrides,
  };
}

describe("Governance Service — Edit Draft, Soft-Archive, Stakeholder Classification & Operational Sorting", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFindWorkflowLogsByReportIds.mockResolvedValue([]);
  });

  it("updates a DRAFT report and blocks editing non-DRAFT reports", async () => {
    const draftRow = makeReportRow({ status: "DRAFT" });
    mockFindReportById.mockResolvedValueOnce(draftRow);
    mockUpdateReportDraftById.mockResolvedValueOnce({
      ...draftRow,
      title: "Laporan Revisi Triwulan IV",
    });

    const okRes = await updateGovernanceReportDraft(coordinatorUser, {
      reportId: REPORT_ID,
      title: "Laporan Revisi Triwulan IV",
      reportType: "ACTIVITY",
      period: "Triwulan IV 2026",
      summary:
        "Ringkasan yang sudah direvisi sesuai catatan evaluasi peninjau program.",
      classification: "INTERNAL",
    });

    expect(okRes.success).toBe(true);
    if (okRes.success) {
      expect(okRes.data.title).toBe("Laporan Revisi Triwulan IV");
    }
    expect(mockRecordAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "ReportDraftUpdated",
        entityId: REPORT_ID,
      })
    );

    mockFindReportById.mockResolvedValueOnce(
      makeReportRow({ status: "APPROVED" })
    );
    const conflictRes = await updateGovernanceReportDraft(coordinatorUser, {
      reportId: REPORT_ID,
      title: "Coba Edit Disetujui",
      reportType: "ACTIVITY",
      period: "Triwulan IV 2026",
      summary: "Ringkasan laporan yang sudah disetujui tidak boleh diubah.",
      classification: "INTERNAL",
    });
    expect(conflictRes.success).toBe(false);
    if (!conflictRes.success) {
      expect(conflictRes.error.code).toBe("RESOURCE_CONFLICT");
    }
  });

  it("soft-archives DRAFT/REJECTED reports and blocks archiving APPROVED reports", async () => {
    mockFindReportById.mockResolvedValueOnce(
      makeReportRow({ status: "REJECTED" })
    );
    mockSoftArchiveReportDraftById.mockResolvedValueOnce({ id: REPORT_ID });

    const okRes = await archiveGovernanceReportDraft(coordinatorUser, {
      reportId: REPORT_ID,
    });
    expect(okRes.success).toBe(true);
    expect(mockRecordAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "ReportDraftArchived",
        entityId: REPORT_ID,
      })
    );

    mockFindReportById.mockResolvedValueOnce(
      makeReportRow({ status: "APPROVED" })
    );
    const blockedRes = await archiveGovernanceReportDraft(coordinatorUser, {
      reportId: REPORT_ID,
    });
    expect(blockedRes.success).toBe(false);
    if (!blockedRes.success) {
      expect(blockedRes.error.code).toBe("RESOURCE_CONFLICT");
    }
  });

  it("restricts STAKEHOLDER viewers to APPROVED STAKEHOLDER/PUBLIC reports only", async () => {
    mockFindReportsByUnitIds.mockResolvedValueOnce([
      makeReportRow({
        id: "r-internal-draft",
        status: "DRAFT",
        classification: "INTERNAL",
      }),
      makeReportRow({
        id: "r-internal-approved",
        status: "APPROVED",
        classification: "INTERNAL",
      }),
      makeReportRow({
        id: "r-stakeholder-approved",
        status: "APPROVED",
        classification: "STAKEHOLDER",
      }),
    ]);

    const res = await listGovernanceReportsForWorkspace(stakeholderUser);
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.map((r) => r.id)).toEqual(["r-stakeholder-approved"]);
    }
  });

  it("sorts internal workspace reports by latest updated by default and supports PRIORITY sort", async () => {
    const rows = [
      makeReportRow({
        id: "r-approved",
        status: "APPROVED",
        updatedAt: new Date("2026-11-30T10:00:00Z"),
      }),
      makeReportRow({
        id: "r-draft",
        status: "DRAFT",
        updatedAt: new Date("2026-11-29T10:00:00Z"),
      }),
      makeReportRow({
        id: "r-org",
        status: "ORGANIZATION_APPROVAL",
        updatedAt: new Date("2026-11-28T10:00:00Z"),
      }),
    ];

    mockFindReportsByUnitIds.mockResolvedValueOnce(rows);
    const defaultRes = await listGovernanceReportsForWorkspace(coordinatorUser);
    expect(defaultRes.success).toBe(true);
    if (defaultRes.success) {
      expect(defaultRes.data.map((r) => r.id)).toEqual([
        "r-approved",
        "r-draft",
        "r-org",
      ]);
    }

    mockFindReportsByUnitIds.mockResolvedValueOnce(rows);
    const priorityRes = await listGovernanceReportsForWorkspace(
      coordinatorUser,
      { sort: "PRIORITY" }
    );
    expect(priorityRes.success).toBe(true);
    if (priorityRes.success) {
      expect(priorityRes.data.map((r) => r.id)).toEqual([
        "r-org",
        "r-draft",
        "r-approved",
      ]);
    }
  });

  it("passes stakeholderOnly flag correctly when computing workspace summary", async () => {
    mockSummarizeReportsByUnitIds.mockResolvedValueOnce({
      totalCount: 2,
      inProgressCount: 0,
      approvedCount: 2,
    });
    const stakeholderSummary = await getGovernanceWorkspaceSummary(stakeholderUser);
    expect(stakeholderSummary).toEqual({
      totalCount: 2,
      inProgressCount: 0,
      approvedCount: 2,
    });
    expect(mockSummarizeReportsByUnitIds).toHaveBeenCalledWith([UNIT_ID], {
      stakeholderOnly: true,
    });

    mockSummarizeReportsByUnitIds.mockResolvedValueOnce({
      totalCount: 5,
      inProgressCount: 3,
      approvedCount: 2,
    });
    const internalSummary = await getGovernanceWorkspaceSummary(coordinatorUser);
    expect(internalSummary).toEqual({
      totalCount: 5,
      inProgressCount: 3,
      approvedCount: 2,
    });
    expect(mockSummarizeReportsByUnitIds).toHaveBeenCalledWith([UNIT_ID], {
      stakeholderOnly: false,
    });
  });
});

describe("Governance Service — Period Metrics & Custom Sorting", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFindWorkflowLogsByReportIds.mockResolvedValue([]);
  });

  it("filters operational metrics by period date range when startDate and endDate are provided", async () => {
    vi.mocked(listStudentsForWorkspace).mockResolvedValueOnce({
      success: true,
      data: { items: [], totalCount: 18, page: 1, pageSize: 50 },
    } as never);
    vi.mocked(listAttendanceSessionHistory).mockResolvedValueOnce({
      success: true,
      data: [
        { sessionDate: "2026-09-15" },
        { sessionDate: "2026-10-12" },
        { sessionDate: "2026-11-20" },
      ],
    } as never);
    vi.mocked(listDevelopmentNotesForWorkspace).mockResolvedValueOnce({
      success: true,
      data: [
        { createdAt: "2026-08-05T10:00:00.000Z" },
        { createdAt: "2026-10-25T10:00:00.000Z" },
      ],
    } as never);

    const metrics = await getGovernanceOperationalMetrics(coordinatorUser, {
      startDate: "2026-10-01",
      endDate: "2026-12-31",
    });

    expect(metrics).toEqual({
      activeStudentsCount: 18,
      recordedAttendanceSessionsCount: 2,
      developmentNotesCount: 1,
    });
  });

  it("supports custom sorting by period (desc/asc) and title (A-Z)", async () => {
    const rows = [
      makeReportRow({
        id: "r-b",
        title: "Beta Laporan",
        periodStart: "2026-07-01",
      }),
      makeReportRow({
        id: "r-a",
        title: "Alfa Laporan",
        periodStart: "2026-10-01",
      }),
      makeReportRow({
        id: "r-c",
        title: "Citra Laporan",
        periodStart: "2026-04-01",
      }),
    ];

    mockFindReportsByUnitIds.mockResolvedValueOnce(rows);
    const descRes = await listGovernanceReportsForWorkspace(coordinatorUser, {
      sort: "PERIOD_DESC",
    });
    expect(descRes.success && descRes.data.map((r) => r.id)).toEqual([
      "r-a",
      "r-b",
      "r-c",
    ]);

    mockFindReportsByUnitIds.mockResolvedValueOnce(rows);
    const ascRes = await listGovernanceReportsForWorkspace(coordinatorUser, {
      sort: "PERIOD_ASC",
    });
    expect(ascRes.success && ascRes.data.map((r) => r.id)).toEqual([
      "r-c",
      "r-b",
      "r-a",
    ]);

    mockFindReportsByUnitIds.mockResolvedValueOnce(rows);
    const titleRes = await listGovernanceReportsForWorkspace(coordinatorUser, {
      sort: "TITLE_ASC",
    });
    expect(titleRes.success && titleRes.data.map((r) => r.id)).toEqual([
      "r-a",
      "r-b",
      "r-c",
    ]);
  });
});

