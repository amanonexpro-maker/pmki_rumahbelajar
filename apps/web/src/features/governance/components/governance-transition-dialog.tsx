"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormBottomSheet } from "@/components/patterns";
import { Button, Textarea } from "@/components/ui";
import { PRIVACY_MESSAGES } from "@/lib/messages";
import type { ReportStatus } from "@/lib/status";
import {
  transitionDecisionFormSchema,
  type TransitionDecisionFormValues,
} from "../validators/governance-validator";

export interface GovernanceTransitionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportTitle?: string;
  reportPeriod?: string;
  targetStatus?: ReportStatus;
  actionTitle?: string;
  onConfirm: (values: TransitionDecisionFormValues) => Promise<void> | void;
  pending: boolean;
}

export function GovernanceTransitionDialog({
  open,
  onOpenChange,
  reportTitle,
  reportPeriod,
  targetStatus = "DRAFT",
  actionTitle,
  onConfirm,
  pending,
}: GovernanceTransitionDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TransitionDecisionFormValues>({
    resolver: zodResolver(transitionDecisionFormSchema),
    defaultValues: {
      targetStatus,
      comment: "",
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({
        targetStatus,
        comment: "",
      });
    }
  }, [open, targetStatus, reset]);

  async function handleFormSubmit(values: TransitionDecisionFormValues) {
    if (pending) return;
    await onConfirm(values);
  }

  const isReject = targetStatus === "REJECTED";

  return (
    <FormBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={actionTitle ?? "Konfirmasi keputusan laporan"}
      description={
        <>
          Dokumen: <strong className="text-foreground">{reportTitle}</strong>{" "}
          ({reportPeriod}). {PRIVACY_MESSAGES.auditLogged}{" "}
          {PRIVACY_MESSAGES.sodApprovalRestricted}
        </>
      }
      dialogClassName="max-w-lg"
      footer={(formId, isMobile) => (
        <div
          className={
            isMobile
              ? "flex flex-col-reverse gap-2 w-full"
              : "flex items-center justify-end gap-2 w-full"
          }
        >
          <Button
            type="button"
            variant="ghost"
            fullWidth={isMobile}
            onClick={() => onOpenChange(false)}
            disabled={pending}
          >
            Batal
          </Button>
          <Button
            type="submit"
            form={formId}
            variant={isReject ? "destructive" : "primary"}
            fullWidth={isMobile}
            disabled={pending}
          >
            {pending ? "Menyimpan..." : "Simpan keputusan"}
          </Button>
        </div>
      )}
    >
      {(formId) => (
        <form
          id={formId}
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-comment`}
              className="block text-sm font-medium text-foreground"
            >
              Catatan atau alasan keputusan {isReject && "*"}
            </label>
            <Textarea
              id={`${formId}-comment`}
              rows={3}
              placeholder={
                isReject
                  ? "Tuliskan alasan penolakan atau bagian yang perlu diperbaiki (minimal 5 karakter)..."
                  : "Tambahkan catatan validasi atau pengesahan (opsional)..."
              }
              {...register("comment")}
            />
            {errors.comment && (
              <p className="text-xs text-danger">{errors.comment.message}</p>
            )}
          </div>
        </form>
      )}
    </FormBottomSheet>
  );
}
