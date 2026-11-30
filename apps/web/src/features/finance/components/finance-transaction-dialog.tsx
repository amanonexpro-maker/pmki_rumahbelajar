"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { Button, Input, Textarea } from "@/components/ui";
import { FormBottomSheet } from "@/components/patterns";
import type { ActionResult } from "@/server/contracts/result";
import {
  FINANCE_TRANSACTION_TYPE_LABELS,
  type FinanceAccountDTO,
  type FinanceCategoryDTO,
  type FinanceTransactionDTO,
} from "../types/finance-types";
import {
  createFinanceTransactionSchema,
  FINANCE_TRANSACTION_TYPE_VALUES,
  type CreateFinanceTransactionInput,
} from "../validators/finance-validator";

type FormValues = z.input<typeof createFinanceTransactionSchema>;

interface FinanceTransactionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: FinanceAccountDTO[];
  categories: FinanceCategoryDTO[];
  onSubmit: (
    values: CreateFinanceTransactionInput
  ) => Promise<ActionResult<FinanceTransactionDTO>>;
}

export function FinanceTransactionDialog({
  open,
  onOpenChange,
  accounts,
  categories,
  onSubmit,
}: FinanceTransactionDialogProps) {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const today = React.useMemo(() => new Date().toISOString().slice(0, 10), []);

  const form = useForm<FormValues>({
    resolver: zodResolver(createFinanceTransactionSchema),
    defaultValues: {
      transactionType: "INCOME",
      transactionDate: today,
      amount: 0,
      accountId: accounts[0]?.id ?? "",
      destinationAccountId: null,
      categoryId: null,
      counterpartyName: "",
      counterpartyAnonymous: true,
      description: "",
      classification: "INTERNAL",
      saveAsDraft: false,
    },
  });

  const {
    control,
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const txType = useWatch({ control, name: "transactionType" });

  const filteredCategories = React.useMemo(
    () => categories.filter((c) => c.transactionType === txType),
    [categories, txType]
  );

  React.useEffect(() => {
    if (open) {
      reset({
        transactionType: "INCOME",
        transactionDate: today,
        amount: 0,
        accountId: accounts[0]?.id ?? "",
        destinationAccountId: null,
        categoryId: null,
        counterpartyName: "",
        counterpartyAnonymous: true,
        description: "",
        classification: "INTERNAL",
        saveAsDraft: false,
      });
    }
  }, [open, accounts, today, reset]);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) setServerError(null);
    onOpenChange(nextOpen);
  }

  async function handleFormSubmit(values: FormValues) {
    setServerError(null);
    const parsed = createFinanceTransactionSchema.safeParse(values);
    if (!parsed.success) {
      setServerError(parsed.error.issues[0]?.message ?? "Periksa data transaksi.");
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
      title="Catat transaksi keuangan"
      description="Catat pemasukan, pengeluaran, atau transfer antarkas dengan bukti dan klasifikasi yang jelas."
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
            {isSubmitting ? "Menyimpan..." : "Simpan transaksi"}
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
              <label
                htmlFor="tx-type"
                className="block text-xs font-medium text-foreground"
              >
                Jenis transaksi *
              </label>
              <select
                id="tx-type"
                className="flex min-h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-foreground focus-ring"
                {...register("transactionType", {
                  onChange: (e) => {
                    const nextType = e.target.value;
                    if (nextType === "TRANSFER") {
                      setValue("categoryId", null);
                    } else {
                      setValue("destinationAccountId", null);
                    }
                  },
                })}
              >
                {FINANCE_TRANSACTION_TYPE_VALUES.map((code) => (
                  <option key={code} value={code}>
                    {FINANCE_TRANSACTION_TYPE_LABELS[code]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="tx-date"
                className="block text-xs font-medium text-foreground"
              >
                Tanggal transaksi *
              </label>
              <Input id="tx-date" type="date" {...register("transactionDate")} />
              {errors.transactionDate && (
                <p className="text-xs text-danger">
                  {errors.transactionDate.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="tx-amount"
                className="block text-xs font-medium text-foreground"
              >
                Nominal (Rp) *
              </label>
              <Input
                id="tx-amount"
                type="number"
                min={1}
                step={1}
                placeholder="Contoh: 250000"
                {...register("amount", { valueAsNumber: true })}
              />
              {errors.amount && (
                <p className="text-xs text-danger">{errors.amount.message}</p>
              )}
            </div>

            <div className="space-y-1">
              <label
                htmlFor="tx-account"
                className="block text-xs font-medium text-foreground"
              >
                {txType === "TRANSFER"
                  ? "Kas / rekening sumber *"
                  : "Kas / rekening *"}
              </label>
              <select
                id="tx-account"
                className="flex min-h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-foreground focus-ring"
                {...register("accountId")}
              >
                <option value="">Pilih kas atau rekening</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
              {errors.accountId && (
                <p className="text-xs text-danger">{errors.accountId.message}</p>
              )}
            </div>
          </div>

          {txType === "TRANSFER" ? (
            <div className="space-y-1">
              <label
                htmlFor="tx-dest-account"
                className="block text-xs font-medium text-foreground"
              >
                Kas / rekening tujuan *
              </label>
              <select
                id="tx-dest-account"
                className="flex min-h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-foreground focus-ring"
                {...register("destinationAccountId")}
              >
                <option value="">Pilih rekening tujuan</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
              {errors.destinationAccountId && (
                <p className="text-xs text-danger">
                  {errors.destinationAccountId.message}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-1">
              <label
                htmlFor="tx-category"
                className="block text-xs font-medium text-foreground"
              >
                Kategori keuangan *
              </label>
              <select
                id="tx-category"
                className="flex min-h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-foreground focus-ring"
                {...register("categoryId")}
              >
                <option value="">Pilih kategori</option>
                {filteredCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.categoryId && (
                <p className="text-xs text-danger">
                  {errors.categoryId.message}
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="tx-counterparty"
                className="block text-xs font-medium text-foreground"
              >
                Pihak terkait (donatur / penerima)
              </label>
              <Input
                id="tx-counterparty"
                placeholder="Opsional, mis. Donatur / Toko ATK"
                {...register("counterpartyName")}
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="tx-classification"
                className="block text-xs font-medium text-foreground"
              >
                Klasifikasi visibilitas
              </label>
              <select
                id="tx-classification"
                className="flex min-h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-foreground focus-ring"
                {...register("classification")}
              >
                <option value="INTERNAL">Internal tim</option>
                <option value="STAKEHOLDER">Pemangku kepentingan</option>
                <option value="PUBLIC">Ringkasan publik</option>
              </select>
            </div>
          </div>

          <label className="flex min-h-11 items-center gap-2.5 text-xs text-foreground cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-border accent-primary focus-ring"
              {...register("counterpartyAnonymous")}
            />
            <span>Samarkan nama pihak terkait pada ringkasan</span>
          </label>

          <div className="space-y-1">
            <label
              htmlFor="tx-description"
              className="block text-xs font-medium text-foreground"
            >
              Keterangan transaksi *
            </label>
            <Textarea
              id="tx-description"
              rows={3}
              placeholder="Jelaskan keperluan atau sumber dana transaksi ini"
              {...register("description")}
            />
            {errors.description && (
              <p className="text-xs text-danger">{errors.description.message}</p>
            )}
          </div>
        </form>
      )}
    </FormBottomSheet>
  );
}

