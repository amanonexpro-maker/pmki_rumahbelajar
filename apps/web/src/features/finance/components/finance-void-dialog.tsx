"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button, Textarea } from "@/components/ui";
import { FormBottomSheet } from "@/components/patterns";
import type { ActionResult } from "@/server/contracts/result";
import type { FinanceTransactionDTO } from "../types/finance-types";
import {
  voidFinanceTransactionSchema,
  type VoidFinanceTransactionInput,
} from "../validators/finance-validator";

export function FinanceVoidDialog({
  transaction,
  onClose,
  onSubmit,
}: {
  transaction: FinanceTransactionDTO | null;
  onClose: () => void;
  onSubmit: (
    values: VoidFinanceTransactionInput
  ) => Promise<ActionResult<{ id: string; status: "VOIDED" }>>;
}) {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<VoidFinanceTransactionInput>({
    resolver: zodResolver(voidFinanceTransactionSchema),
    defaultValues: {
      transactionId: transaction?.id ?? "",
      reason: "",
    },
  });

  React.useEffect(() => {
    if (transaction) {
      reset({ transactionId: transaction.id, reason: "" });
    }
  }, [transaction, reset]);

  function handleClose() {
    setServerError(null);
    onClose();
  }

  async function handleFormSubmit(values: VoidFinanceTransactionInput) {
    setServerError(null);
    const res = await onSubmit(values);
    if (!res.success) {
      setServerError(res.error.message);
      return;
    }
    onClose();
  }

  return (
    <FormBottomSheet
      open={Boolean(transaction)}
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
      title="Batalkan transaksi keuangan"
      description={
        transaction
          ? `Transaksi ${transaction.transactionNumber} akan ditandai dibatalkan dan dicatat di jejak audit.`
          : undefined
      }
      footer={(formId, isMobile) => (
        <>
          <Button
            type="button"
            variant="ghost"
            onClick={handleClose}
            disabled={isSubmitting}
            fullWidth={isMobile}
          >
            Kembali
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="destructive"
            disabled={isSubmitting}
            fullWidth={isMobile}
          >
            {isSubmitting ? "Memproses..." : "Batalkan transaksi"}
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
          <input type="hidden" {...register("transactionId")} />
          <div className="space-y-1">
            <label htmlFor="void-reason" className="block text-xs font-medium">
              Alasan pembatalan *
            </label>
            <Textarea
              id="void-reason"
              rows={3}
              placeholder="Tuliskan alasan pembatalan transaksi ini"
              {...register("reason")}
            />
            {errors.reason && (
              <p className="text-xs text-danger">{errors.reason.message}</p>
            )}
          </div>
        </form>
      )}
    </FormBottomSheet>
  );
}

