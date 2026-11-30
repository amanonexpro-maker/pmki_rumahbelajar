import { describe, expect, it } from "vitest";
import {
  createFinancePeriodSchema,
  createFinanceTransactionSchema,
  voidFinanceTransactionSchema,
} from "./validators/finance-validator";

const ACCOUNT_A = "01945000-0000-7000-8000-000000000001";
const ACCOUNT_B = "01945000-0000-7000-8000-000000000002";
const CATEGORY_INCOME = "01945000-0000-7000-8000-000000000010";

describe("finance-validator", () => {
  it("accepts valid INCOME transaction", () => {
    const parsed = createFinanceTransactionSchema.safeParse({
      transactionType: "INCOME",
      transactionDate: "2026-11-30",
      amount: 500000,
      accountId: ACCOUNT_A,
      categoryId: CATEGORY_INCOME,
      description: "Donasi bulanan untuk alat tulis",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects non-positive or non-integer amount", () => {
    const zero = createFinanceTransactionSchema.safeParse({
      transactionType: "INCOME",
      transactionDate: "2026-11-30",
      amount: 0,
      accountId: ACCOUNT_A,
      categoryId: CATEGORY_INCOME,
      description: "Nominal nol",
    });
    expect(zero.success).toBe(false);

    const decimal = createFinanceTransactionSchema.safeParse({
      transactionType: "INCOME",
      transactionDate: "2026-11-30",
      amount: 100.5,
      accountId: ACCOUNT_A,
      categoryId: CATEGORY_INCOME,
      description: "Nominal desimal",
    });
    expect(decimal.success).toBe(false);
  });

  it("requires destinationAccountId and forbids categoryId for TRANSFER", () => {
    const missingDest = createFinanceTransactionSchema.safeParse({
      transactionType: "TRANSFER",
      transactionDate: "2026-11-30",
      amount: 250000,
      accountId: ACCOUNT_A,
      description: "Tarik tunai dari bank ke kas",
    });
    expect(missingDest.success).toBe(false);

    const sameAccount = createFinanceTransactionSchema.safeParse({
      transactionType: "TRANSFER",
      transactionDate: "2026-11-30",
      amount: 250000,
      accountId: ACCOUNT_A,
      destinationAccountId: ACCOUNT_A,
      description: "Transfer ke rekening sama",
    });
    expect(sameAccount.success).toBe(false);

    const withCategory = createFinanceTransactionSchema.safeParse({
      transactionType: "TRANSFER",
      transactionDate: "2026-11-30",
      amount: 250000,
      accountId: ACCOUNT_A,
      destinationAccountId: ACCOUNT_B,
      categoryId: CATEGORY_INCOME,
      description: "Transfer dengan kategori",
    });
    expect(withCategory.success).toBe(false);

    const validTransfer = createFinanceTransactionSchema.safeParse({
      transactionType: "TRANSFER",
      transactionDate: "2026-11-30",
      amount: 250000,
      accountId: ACCOUNT_A,
      destinationAccountId: ACCOUNT_B,
      description: "Tarik tunai dari bank ke kas operasional",
    });
    expect(validTransfer.success).toBe(true);
  });

  it("validates period date range and void reason", () => {
    const invalidRange = createFinancePeriodSchema.safeParse({
      code: "2026-11",
      title: "Laporan November 2026",
      periodStart: "2026-11-30",
      periodEnd: "2026-11-01",
    });
    expect(invalidRange.success).toBe(false);

    const shortVoid = voidFinanceTransactionSchema.safeParse({
      transactionId: ACCOUNT_A,
      reason: "abc",
    });
    expect(shortVoid.success).toBe(false);
  });
});

