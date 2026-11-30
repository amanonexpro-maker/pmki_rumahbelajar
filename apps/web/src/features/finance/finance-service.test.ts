import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/server/auth/session";

const {
  mockFindFinanceTransactionById,
  mockFindFinancePeriodById,
  mockFindFinanceShareLinkByTokenHash,
  mockFindFinanceCategoriesByUnitIds,
  mockFindFinanceTransactionsInDateRange,
  mockUpdateFinanceTransactionVoided,
  mockIncrementShareLinkAccess,
  mockLinkFinancePeriodReport,
  mockLinkFinancePeriodPublication,
  mockCreateGovernanceReport,
  mockCreatePublicationDraft,
  mockRecordDomainAuditEvent,
} = vi.hoisted(() => ({
  mockFindFinanceTransactionById: vi.fn(),
  mockFindFinancePeriodById: vi.fn(),
  mockFindFinanceShareLinkByTokenHash: vi.fn(),
  mockFindFinanceCategoriesByUnitIds: vi.fn(),
  mockFindFinanceTransactionsInDateRange: vi.fn(),
  mockUpdateFinanceTransactionVoided: vi.fn(),
  mockIncrementShareLinkAccess: vi.fn(),
  mockLinkFinancePeriodReport: vi.fn(),
  mockLinkFinancePeriodPublication: vi.fn(),
  mockCreateGovernanceReport: vi.fn(),
  mockCreatePublicationDraft: vi.fn(),
  mockRecordDomainAuditEvent: vi.fn(),
}));

vi.mock("./repositories/finance-repository", () => ({
  findFinanceAccountsByUnitIds: vi.fn(),
  findFinanceAccountById: vi.fn(),
  insertFinanceAccount: vi.fn(),
  findFinanceCategoriesByUnitIds: mockFindFinanceCategoriesByUnitIds,
  findFinanceCategoryById: vi.fn(),
  insertFinanceCategory: vi.fn(),
  findFinanceTransactionsByUnitIds: vi.fn(),
  findFinanceTransactionsInDateRange: mockFindFinanceTransactionsInDateRange,
  findFinanceTransactionById: mockFindFinanceTransactionById,
  insertFinanceTransaction: vi.fn(),
  updateFinanceTransactionVerification: vi.fn(),
  updateFinanceTransactionVoided: mockUpdateFinanceTransactionVoided,
  findFinancePeriodsByUnitIds: vi.fn(),
  findFinancePeriodById: mockFindFinancePeriodById,
  insertFinancePeriod: vi.fn(),
  closeFinancePeriodById: vi.fn(),
  linkFinancePeriodReport: mockLinkFinancePeriodReport,
  linkFinancePeriodPublication: mockLinkFinancePeriodPublication,
  insertFinanceShareLink: vi.fn(),
  findFinanceShareLinksByUnitIds: vi.fn(),
  findFinanceShareLinkById: vi.fn(),
  findFinanceShareLinkByTokenHash: mockFindFinanceShareLinkByTokenHash,
  incrementShareLinkAccess: mockIncrementShareLinkAccess,
  revokeFinanceShareLinkById: vi.fn(),
  findApprovedPublicTransparencyPeriods: vi.fn(),
}));

vi.mock("@/features/audit", () => ({
  recordDomainAuditEvent: mockRecordDomainAuditEvent,
}));

vi.mock("@/features/governance", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/governance")>();
  return {
    ...actual,
    createGovernanceReport: mockCreateGovernanceReport,
  };
});

vi.mock("@/features/publishing", () => ({
  createPublicationDraft: mockCreatePublicationDraft,
}));

import {
  computeAccountBalances,
  computePeriodSnapshot,
  createPublicationDraftFromFinancePeriod,
  hashShareToken,
  resolveSharedFinanceReportByToken,
  submitFinancePeriodToGovernance,
  verifyFinanceTransaction,
  voidFinanceTransaction,
} from "./services/finance-service";

const ORG_ID = "01945000-0000-7000-8000-000000000100";
const UNIT_ID = "01945000-0000-7000-8000-000000000200";
const TX_ID = "01945000-0000-7000-8000-000000000300";
const PERIOD_ID = "01945000-0000-7000-8000-000000000400";

const actor: SessionUser = {
  id: "user-1",
  email: "admin@pmki.local",
  name: "Admin Unit",
  roles: ["UNIT_COORDINATOR"],
  permissions: [
    "finance.read",
    "finance.transaction.verify",
    "finance.transaction.void",
  ],
  memberships: [{ organizationId: ORG_ID, serviceUnitId: UNIT_ID }],
};

describe("finance-service calculations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("computes multi-cash balances accurately and excludes DRAFT/VOIDED", () => {
    const balances = computeAccountBalances(
      [
        { id: "acc-bank", openingBalance: 1_000_000 },
        { id: "acc-cash", openingBalance: 200_000 },
      ],
      [
        {
          transactionType: "INCOME",
          status: "VERIFIED",
          amount: 500_000,
          accountId: "acc-bank",
          destinationAccountId: null,
        },
        {
          transactionType: "TRANSFER",
          status: "RECORDED",
          amount: 300_000,
          accountId: "acc-bank",
          destinationAccountId: "acc-cash",
        },
        {
          transactionType: "EXPENSE",
          status: "VERIFIED",
          amount: 150_000,
          accountId: "acc-cash",
          destinationAccountId: null,
        },
        {
          transactionType: "EXPENSE",
          status: "VOIDED",
          amount: 999_000,
          accountId: "acc-bank",
          destinationAccountId: null,
        },
        {
          transactionType: "INCOME",
          status: "DRAFT",
          amount: 888_000,
          accountId: "acc-cash",
          destinationAccountId: null,
        },
      ]
    );

    expect(balances.get("acc-bank")).toBe(1_200_000);
    expect(balances.get("acc-cash")).toBe(350_000);
  });

  it("excludes TRANSFER from period income/expense totals to prevent double counting", () => {
    const snapshot = computePeriodSnapshot({
      accounts: [
        {
          id: "acc-bank",
          name: "Rekening Bank Yayasan",
          accountType: "BANK",
          openingBalance: 1_000_000,
        },
        {
          id: "acc-cash",
          name: "Kas Tunai",
          accountType: "CASH",
          openingBalance: 0,
        },
      ],
      categories: [
        {
          id: "cat-donasi",
          name: "Donasi Individu",
          publicLabel: "Donasi Masyarakat",
        },
        {
          id: "cat-ops",
          name: "Alat Tulis Belajar",
          publicLabel: null,
        },
      ],
      transactions: [
        {
          transactionType: "INCOME",
          status: "VERIFIED",
          amount: 750_000,
          accountId: "acc-bank",
          destinationAccountId: null,
          categoryId: "cat-donasi",
        },
        {
          transactionType: "TRANSFER",
          status: "VERIFIED",
          amount: 400_000,
          accountId: "acc-bank",
          destinationAccountId: "acc-cash",
          categoryId: null,
        },
        {
          transactionType: "EXPENSE",
          status: "RECORDED",
          amount: 250_000,
          accountId: "acc-cash",
          destinationAccountId: null,
          categoryId: "cat-ops",
        },
      ],
    });

    expect(snapshot.totalIncome).toBe(750_000);
    expect(snapshot.totalExpense).toBe(250_000);
    expect(snapshot.netBalanceChange).toBe(500_000);
    expect(snapshot.closingBalanceTotal).toBe(1_500_000);
    expect(snapshot.incomeByCategory[0]?.label).toBe("Donasi Masyarakat");
    expect(snapshot.expenseByCategory[0]?.label).toBe("Alat Tulis Belajar");
    expect(snapshot.transactionCount).toBe(3);
  });
});

describe("finance-service workflows", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks self-verification via SoD policy", async () => {
    mockFindFinanceTransactionById.mockResolvedValue({
      id: TX_ID,
      organizationId: ORG_ID,
      serviceUnitId: UNIT_ID,
      createdBy: actor.id,
      status: "RECORDED",
    });

    const result = await verifyFinanceTransaction(actor, TX_ID);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.code).toBe("POLICY_DENIED");
    }
  });

  it("prevents voiding a transaction inside a CLOSED period", async () => {
    mockFindFinanceTransactionById.mockResolvedValue({
      id: TX_ID,
      organizationId: ORG_ID,
      serviceUnitId: UNIT_ID,
      periodId: PERIOD_ID,
      status: "VERIFIED",
    });
    mockFindFinancePeriodById.mockResolvedValue({
      id: PERIOD_ID,
      status: "CLOSED",
    });

    const result = await voidFinanceTransaction(actor, {
      transactionId: TX_ID,
      reason: "Salah input nominal transaksi",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.code).toBe("RESOURCE_CONFLICT");
    }
    expect(mockUpdateFinanceTransactionVoided).not.toHaveBeenCalled();
  });

  it("resolves valid share token and filters out INTERNAL transactions", async () => {
    const rawToken = "valid-donor-share-token-123456";
    mockFindFinanceShareLinkByTokenHash.mockResolvedValue({
      id: "link-1",
      periodId: PERIOD_ID,
      title: "Laporan Donatur November 2026",
      recipientLabel: "Para Donatur",
      tokenHash: hashShareToken(rawToken),
      revokedAt: null,
      expiresAt: new Date(Date.now() + 86_400_000),
    });
    mockFindFinancePeriodById.mockResolvedValue({
      id: PERIOD_ID,
      serviceUnitId: UNIT_ID,
      title: "November 2026",
      periodStart: "2026-11-01",
      periodEnd: "2026-11-30",
      snapshot: {
        totalIncome: 500_000,
        totalExpense: 100_000,
        netBalanceChange: 400_000,
        openingBalanceTotal: 0,
        closingBalanceTotal: 400_000,
        incomeByCategory: [],
        expenseByCategory: [],
        accountBalances: [],
        transactionCount: 2,
      },
    });
    mockFindFinanceCategoriesByUnitIds.mockResolvedValue([
      { id: "cat-1", name: "Donasi", publicLabel: "Donasi Umum" },
    ]);
    mockFindFinanceTransactionsInDateRange.mockResolvedValue([
      {
        transactionDate: "2026-11-05",
        transactionType: "INCOME",
        categoryId: "cat-1",
        amount: 500_000,
        description: "Donasi bulanan",
        classification: "STAKEHOLDER",
      },
      {
        transactionDate: "2026-11-06",
        transactionType: "EXPENSE",
        categoryId: "cat-1",
        amount: 100_000,
        description: "Biaya internal rahasia",
        classification: "INTERNAL",
      },
    ]);

    const res = await resolveSharedFinanceReportByToken(rawToken);
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.highlights).toHaveLength(1);
      expect(res.data.highlights[0]?.categoryLabel).toBe("Donasi Umum");
    }
    expect(mockIncrementShareLinkAccess).toHaveBeenCalledWith("link-1");
  });

  it("submits closed finance period to governance and links reportId", async () => {
    const periodActor: SessionUser = {
      ...actor,
      permissions: ["finance.period.close"],
    };
    mockFindFinancePeriodById.mockResolvedValue({
      id: PERIOD_ID,
      serviceUnitId: UNIT_ID,
      title: "November 2026",
      periodStart: "2026-11-01",
      periodEnd: "2026-11-30",
      status: "CLOSED",
      reportId: null,
      snapshot: {
        totalIncome: 1_000_000,
        totalExpense: 400_000,
        netBalanceChange: 600_000,
        openingBalanceTotal: 0,
        closingBalanceTotal: 600_000,
        incomeByCategory: [],
        expenseByCategory: [],
        accountBalances: [],
        transactionCount: 3,
      },
    });
    mockCreateGovernanceReport.mockResolvedValue({
      success: true,
      data: { id: "rep-1" },
    });

    const res = await submitFinancePeriodToGovernance(
      periodActor,
      PERIOD_ID,
      "PUBLIC"
    );
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.reportId).toBe("rep-1");
    }
    expect(mockLinkFinancePeriodReport).toHaveBeenCalledWith(
      PERIOD_ID,
      "rep-1",
      periodActor.id
    );
  });

  it("creates publishing draft from closed finance period and links publicationId", async () => {
    const periodActor: SessionUser = {
      ...actor,
      permissions: ["finance.period.close"],
    };
    mockFindFinancePeriodById.mockResolvedValue({
      id: PERIOD_ID,
      serviceUnitId: UNIT_ID,
      title: "November 2026",
      periodStart: "2026-11-01",
      periodEnd: "2026-11-30",
      status: "CLOSED",
      publicationId: null,
      snapshot: {
        totalIncome: 1_000_000,
        totalExpense: 400_000,
        netBalanceChange: 600_000,
        openingBalanceTotal: 0,
        closingBalanceTotal: 600_000,
        incomeByCategory: [{ categoryId: "c1", label: "Donasi", total: 1_000_000 }],
        expenseByCategory: [{ categoryId: "c2", label: "Operasional", total: 400_000 }],
        accountBalances: [],
        transactionCount: 3,
      },
    });
    mockCreatePublicationDraft.mockResolvedValue({
      success: true,
      data: { id: "pub-1" },
    });

    const res = await createPublicationDraftFromFinancePeriod(
      periodActor,
      PERIOD_ID
    );
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.publicationId).toBe("pub-1");
    }
    expect(mockLinkFinancePeriodPublication).toHaveBeenCalledWith(
      PERIOD_ID,
      "pub-1",
      periodActor.id
    );
  });
});

