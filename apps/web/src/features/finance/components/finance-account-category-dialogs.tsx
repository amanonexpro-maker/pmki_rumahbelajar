"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Button, Input } from "@/components/ui";
import { FormBottomSheet } from "@/components/patterns";
import type { ActionResult } from "@/server/contracts/result";
import {
  FINANCE_ACCOUNT_TYPE_LABELS,
  type FinanceAccountDTO,
  type FinanceCategoryDTO,
} from "../types/finance-types";
import {
  createFinanceAccountSchema,
  createFinanceCategorySchema,
  FINANCE_ACCOUNT_TYPE_VALUES,
  type CreateFinanceAccountInput,
  type CreateFinanceCategoryInput,
} from "../validators/finance-validator";

type AccountFormValues = z.input<typeof createFinanceAccountSchema>;
type CategoryFormValues = z.input<typeof createFinanceCategorySchema>;

export function FinanceAccountDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    values: CreateFinanceAccountInput
  ) => Promise<ActionResult<FinanceAccountDTO>>;
}) {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AccountFormValues>({
    resolver: zodResolver(createFinanceAccountSchema),
    defaultValues: {
      code: "",
      name: "",
      accountType: "BANK",
      accountNumberMasked: "",
      openingBalance: 0,
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({
        code: "",
        name: "",
        accountType: "BANK",
        accountNumberMasked: "",
        openingBalance: 0,
      });
    }
  }, [open, reset]);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) setServerError(null);
    onOpenChange(nextOpen);
  }

  async function handleFormSubmit(values: AccountFormValues) {
    setServerError(null);
    const parsed = createFinanceAccountSchema.safeParse(values);
    if (!parsed.success) {
      setServerError(parsed.error.issues[0]?.message ?? "Periksa data akun.");
      return;
    }
    const res = await onSubmit(parsed.data);
    if (!res.success) {
      setServerError(res.error.message);
      return;
    }
    onOpenChange(false);
  }

  return (
    <FormBottomSheet
      open={open}
      onOpenChange={handleOpenChange}
      title="Tambah kas atau rekening"
      description="Tambahkan kas tunai, rekening bank, atau dompet digital untuk pencatatan multi-kas."
      footer={(formId, isMobile) => (
        <>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            fullWidth={isMobile}
          >
            Batal
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={isSubmitting}
            fullWidth={isMobile}
          >
            {isSubmitting ? "Menyimpan..." : "Simpan kas & rekening"}
          </Button>
        </>
      )}
    >
      {(formId) => (
        <form
          id={formId}
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
          className="space-y-4"
        >
          {serverError && (
            <p
              role="alert"
              className="rounded-md border border-danger-border bg-danger-soft px-3 py-2 text-xs text-danger-foreground"
            >
              {serverError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="acc-code" className="block text-xs font-medium">
                Kode akun *
              </label>
              <Input
                id="acc-code"
                placeholder="Contoh: BANK-YYS"
                {...register("code")}
              />
              {errors.code && (
                <p className="text-xs text-danger">{errors.code.message}</p>
              )}
            </div>
            <div className="space-y-1">
              <label htmlFor="acc-type" className="block text-xs font-medium">
                Jenis akun *
              </label>
              <select
                id="acc-type"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-ring"
                {...register("accountType")}
              >
                {FINANCE_ACCOUNT_TYPE_VALUES.map((t) => (
                  <option key={t} value={t}>
                    {FINANCE_ACCOUNT_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="acc-name" className="block text-xs font-medium">
              Nama kas / rekening *
            </label>
            <Input
              id="acc-name"
              placeholder="Contoh: Rekening Operasional Griya Asih"
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-danger">{errors.name.message}</p>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="acc-masked" className="block text-xs font-medium">
                Nomor rekening tersamar
              </label>
              <Input
                id="acc-masked"
                placeholder="Contoh: **** 4821"
                {...register("accountNumberMasked")}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="acc-opening" className="block text-xs font-medium">
                Saldo awal (Rp)
              </label>
              <Input
                id="acc-opening"
                type="number"
                min={0}
                step={1}
                {...register("openingBalance", { valueAsNumber: true })}
              />
              {errors.openingBalance && (
                <p className="text-xs text-danger">
                  {errors.openingBalance.message}
                </p>
              )}
            </div>
          </div>
        </form>
      )}
    </FormBottomSheet>
  );
}

export function FinanceCategoryDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    values: CreateFinanceCategoryInput
  ) => Promise<ActionResult<FinanceCategoryDTO>>;
}) {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(createFinanceCategorySchema),
    defaultValues: {
      code: "",
      name: "",
      transactionType: "INCOME",
      publicLabel: "",
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({
        code: "",
        name: "",
        transactionType: "INCOME",
        publicLabel: "",
      });
    }
  }, [open, reset]);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) setServerError(null);
    onOpenChange(nextOpen);
  }

  async function handleFormSubmit(values: CategoryFormValues) {
    setServerError(null);
    const parsed = createFinanceCategorySchema.safeParse(values);
    if (!parsed.success) {
      setServerError(parsed.error.issues[0]?.message ?? "Periksa data kategori.");
      return;
    }
    const res = await onSubmit(parsed.data);
    if (!res.success) {
      setServerError(res.error.message);
      return;
    }
    onOpenChange(false);
  }

  return (
    <FormBottomSheet
      open={open}
      onOpenChange={handleOpenChange}
      title="Tambah kategori keuangan"
      description="Kategori membantu mengelompokkan sumber pemasukan dan pos penyaluran dana."
      footer={(formId, isMobile) => (
        <>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            fullWidth={isMobile}
          >
            Batal
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={isSubmitting}
            fullWidth={isMobile}
          >
            {isSubmitting ? "Menyimpan..." : "Simpan kategori"}
          </Button>
        </>
      )}
    >
      {(formId) => (
        <form
          id={formId}
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
          className="space-y-4"
        >
          {serverError && (
            <p
              role="alert"
              className="rounded-md border border-danger-border bg-danger-soft px-3 py-2 text-xs text-danger-foreground"
            >
              {serverError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="cat-code" className="block text-xs font-medium">
                Kode kategori *
              </label>
              <Input
                id="cat-code"
                placeholder="Contoh: DON-IND"
                {...register("code")}
              />
              {errors.code && (
                <p className="text-xs text-danger">{errors.code.message}</p>
              )}
            </div>
            <div className="space-y-1">
              <label htmlFor="cat-type" className="block text-xs font-medium">
                Jenis mutasi *
              </label>
              <select
                id="cat-type"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-ring"
                {...register("transactionType")}
              >
                <option value="INCOME">Pemasukan</option>
                <option value="EXPENSE">Pengeluaran</option>
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="cat-name" className="block text-xs font-medium">
              Nama kategori *
            </label>
            <Input
              id="cat-name"
              placeholder="Contoh: Donasi Individu"
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-danger">{errors.name.message}</p>
            )}
          </div>
          <div className="space-y-1">
            <label htmlFor="cat-public" className="block text-xs font-medium">
              Label ringkasan publik (opsional)
            </label>
            <Input
              id="cat-public"
              placeholder="Contoh: Dukungan Masyarakat"
              {...register("publicLabel")}
            />
          </div>
        </form>
      )}
    </FormBottomSheet>
  );
}

