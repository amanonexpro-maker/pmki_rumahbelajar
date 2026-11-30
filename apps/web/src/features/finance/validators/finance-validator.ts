import { z } from "zod";

const DATA_CLASSIFICATION_VALUES = [
  "PUBLIC",
  "STAKEHOLDER",
  "INTERNAL",
  "CONFIDENTIAL",
] as const;

export const FINANCE_ACCOUNT_TYPE_VALUES = ["CASH", "BANK", "EWALLET"] as const;
export const FINANCE_TRANSACTION_TYPE_VALUES = [
  "INCOME",
  "EXPENSE",
  "TRANSFER",
] as const;
export const FINANCE_TRANSACTION_STATUS_VALUES = [
  "DRAFT",
  "RECORDED",
  "VERIFIED",
  "VOIDED",
] as const;
export const FINANCE_PERIOD_STATUS_VALUES = ["OPEN", "CLOSED"] as const;

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.");

export const createFinanceAccountSchema = z.object({
  serviceUnitId: z.string().uuid().optional(),
  code: z
    .string()
    .trim()
    .min(2, "Kode kas/rekening minimal 2 karakter.")
    .max(32, "Kode kas/rekening maksimal 32 karakter.")
    .regex(/^[A-Z0-9_-]+$/i, "Kode hanya boleh huruf, angka, garis bawah, atau tanda hubung."),
  name: z
    .string()
    .trim()
    .min(3, "Masukkan nama kas/rekening (minimal 3 karakter).")
    .max(120, "Nama kas/rekening maksimal 120 karakter."),
  accountType: z.enum(FINANCE_ACCOUNT_TYPE_VALUES, {
    message: "Pilih jenis kas atau rekening.",
  }),
  accountNumberMasked: z
    .string()
    .trim()
    .max(40, "Nomor rekening tersamar maksimal 40 karakter.")
    .optional()
    .nullable(),
  openingBalance: z
    .number()
    .int("Saldo awal harus berupa bilangan bulat rupiah.")
    .min(0, "Saldo awal tidak boleh negatif.")
    .default(0),
});

export type CreateFinanceAccountInput = z.infer<typeof createFinanceAccountSchema>;

export const createFinanceCategorySchema = z.object({
  serviceUnitId: z.string().uuid().optional(),
  code: z
    .string()
    .trim()
    .min(2, "Kode kategori minimal 2 karakter.")
    .max(32, "Kode kategori maksimal 32 karakter."),
  name: z
    .string()
    .trim()
    .min(3, "Masukkan nama kategori (minimal 3 karakter).")
    .max(120, "Nama kategori maksimal 120 karakter."),
  transactionType: z.enum(["INCOME", "EXPENSE"], {
    message: "Kategori hanya berlaku untuk pemasukan atau pengeluaran.",
  }),
  description: z.string().trim().max(300).optional().nullable(),
  publicLabel: z.string().trim().max(120).optional().nullable(),
});

export type CreateFinanceCategoryInput = z.infer<typeof createFinanceCategorySchema>;

export const createFinanceTransactionSchema = z
  .object({
    serviceUnitId: z.string().uuid().optional(),
    programId: z.string().uuid().optional().nullable(),
    periodId: z.string().uuid().optional().nullable(),
    transactionType: z.enum(FINANCE_TRANSACTION_TYPE_VALUES, {
      message: "Pilih jenis transaksi.",
    }),
    transactionDate: isoDateSchema,
    amount: z
      .number()
      .int("Nominal transaksi harus berupa bilangan bulat rupiah.")
      .positive("Nominal transaksi harus lebih dari 0."),
    accountId: z.string().uuid("Pilih akun kas/rekening sumber."),
    destinationAccountId: z.string().uuid().optional().nullable(),
    categoryId: z.string().uuid().optional().nullable(),
    counterpartyName: z
      .string()
      .trim()
      .max(120, "Nama pihak terkait maksimal 120 karakter.")
      .optional()
      .nullable(),
    counterpartyAnonymous: z.boolean().default(true),
    description: z
      .string()
      .trim()
      .min(4, "Masukkan keterangan transaksi (minimal 4 karakter).")
      .max(500, "Keterangan transaksi maksimal 500 karakter."),
    classification: z.enum(DATA_CLASSIFICATION_VALUES).default("INTERNAL"),
    receiptMediaId: z.string().uuid().optional().nullable(),
    saveAsDraft: z.boolean().default(false),
  })
  .superRefine((val, ctx) => {
    if (val.transactionType === "TRANSFER") {
      if (!val.destinationAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["destinationAccountId"],
          message: "Pilih akun kas/rekening tujuan untuk transfer antarkas.",
        });
      } else if (val.destinationAccountId === val.accountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["destinationAccountId"],
          message: "Rekening tujuan tidak boleh sama dengan rekening sumber.",
        });
      }
      if (val.categoryId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["categoryId"],
          message: "Transfer antarkas tidak menggunakan kategori pemasukan/pengeluaran.",
        });
      }
    } else {
      if (val.destinationAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["destinationAccountId"],
          message: "Rekening tujuan hanya diisi untuk transfer antarkas.",
        });
      }
      if (!val.categoryId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["categoryId"],
          message: "Pilih kategori keuangan untuk pemasukan atau pengeluaran.",
        });
      }
    }
  });

export type CreateFinanceTransactionInput = z.infer<
  typeof createFinanceTransactionSchema
>;

export const voidFinanceTransactionSchema = z.object({
  transactionId: z.string().uuid("ID transaksi tidak valid."),
  reason: z
    .string()
    .trim()
    .min(5, "Masukkan alasan pembatalan transaksi (minimal 5 karakter).")
    .max(300, "Alasan pembatalan maksimal 300 karakter."),
});

export type VoidFinanceTransactionInput = z.infer<
  typeof voidFinanceTransactionSchema
>;

export const createFinancePeriodSchema = z
  .object({
    serviceUnitId: z.string().uuid().optional(),
    code: z
      .string()
      .trim()
      .min(3, "Kode periode minimal 3 karakter.")
      .max(32, "Kode periode maksimal 32 karakter."),
    title: z
      .string()
      .trim()
      .min(5, "Masukkan judul periode keuangan (minimal 5 karakter).")
      .max(150, "Judul periode maksimal 150 karakter."),
    periodStart: isoDateSchema,
    periodEnd: isoDateSchema,
    notes: z.string().trim().max(500).optional().nullable(),
  })
  .superRefine((val, ctx) => {
    if (val.periodStart > val.periodEnd) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["periodEnd"],
        message: "Tanggal selesai periode tidak boleh mendahului tanggal mulai.",
      });
    }
  });

export type CreateFinancePeriodInput = z.infer<typeof createFinancePeriodSchema>;

export const createFinanceShareLinkSchema = z.object({
  serviceUnitId: z.string().uuid().optional(),
  periodId: z.string().uuid("Pilih periode keuangan yang akan dibagikan."),
  programId: z.string().uuid().optional().nullable(),
  title: z
    .string()
    .trim()
    .min(4, "Masukkan judul tautan berbagi (minimal 4 karakter).")
    .max(150, "Judul tautan maksimal 150 karakter."),
  recipientLabel: z
    .string()
    .trim()
    .max(120, "Label penerima maksimal 120 karakter.")
    .optional()
    .nullable(),
  expiresInDays: z
    .number()
    .int()
    .min(1, "Masa berlaku minimal 1 hari.")
    .max(365, "Masa berlaku maksimal 365 hari.")
    .optional()
    .nullable(),
});

export type CreateFinanceShareLinkInput = z.infer<
  typeof createFinanceShareLinkSchema
>;

