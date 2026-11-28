"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { FormBottomSheet } from "@/components/patterns";
import {
  Button,
  Icon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/components/ui";
import { PRIVACY_MESSAGES } from "@/lib/messages";
import type {
  MediaAssetDTO,
  MediaStudentOptionDTO,
} from "../types/media-types";
import {
  mediaReviewFormSchema,
  type MediaReviewFormValues,
} from "../validators/media-validator";
import { MediaStudentSelector } from "./media-student-selector";

export interface MediaReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asset: MediaAssetDTO | null;
  studentOptions?: MediaStudentOptionDTO[];
  onSubmit: (values: MediaReviewFormValues) => Promise<void> | void;
  onArchive?: (asset: MediaAssetDTO) => Promise<void> | void;
  pending: boolean;
}

const DEFAULT_VALUES: MediaReviewFormValues = {
  eligibleForPublic: true,
  reviewNotes: "",
  subjectStudentIds: [],
};

function MediaReviewArchiveConfirm({
  pending,
  onConfirm,
  onCancel,
}: {
  pending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="rounded-control border border-danger/30 bg-danger-soft p-3 text-xs text-danger space-y-2">
      <p className="font-medium">
        Arsipkan dokumentasi ini? Berkas akan disembunyikan dari daftar dan
        ditarik dari kanal publik.
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={pending}
          onClick={onConfirm}
        >
          Ya, arsipkan
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={onCancel}
        >
          Batal
        </Button>
      </div>
    </div>
  );
}

export function MediaReviewDialog({
  open,
  onOpenChange,
  asset,
  studentOptions = [],
  onSubmit,
  onArchive,
  pending,
}: MediaReviewDialogProps) {
  const [confirmArchive, setConfirmArchive] = React.useState(false);

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MediaReviewFormValues>({
    resolver: zodResolver(mediaReviewFormSchema),
    defaultValues: {
      eligibleForPublic: asset ? asset.eligibleForPublic || !asset.privacyReviewed : true,
      reviewNotes: "",
      subjectStudentIds: asset?.subjectStudentIds ?? [],
    },
  });

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setConfirmArchive(false);
      reset(DEFAULT_VALUES);
    }
    onOpenChange(nextOpen);
  }

  async function handleConfirmReview(values: MediaReviewFormValues) {
    if (!asset || pending) return;
    await onSubmit(values);
  }

  return (
    <FormBottomSheet
      open={open}
      onOpenChange={handleOpenChange}
      title="Tinjau dokumentasi"
      description={
        asset ? (
          <>
            Tentukan kelayakan publikasi untuk{" "}
            <strong className="text-foreground">{asset.title}</strong>. Pastikan
            seluruh peserta didik yang tampak telah memiliki Persetujuan Foto &
            Video aktif. {PRIVACY_MESSAGES.auditLogged}
          </>
        ) : undefined
      }
      footer={(formId, isMobile) => (
        <div
          className={
            isMobile
              ? "flex flex-col-reverse gap-2 w-full"
              : "flex items-center justify-between gap-2 w-full"
          }
        >
          {onArchive && asset ? (
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => setConfirmArchive((prev) => !prev)}
              leftIcon={<Icon icon={Trash2} size="xs" />}
              className="text-danger hover:text-danger hover:bg-danger-soft/50"
            >
              Arsipkan berkas
            </Button>
          ) : (
            <span />
          )}

          <div
            className={
              isMobile
                ? "flex flex-col-reverse gap-2 w-full"
                : "flex items-center gap-2"
            }
          >
            <Button
              type="button"
              variant="ghost"
              onClick={() => handleOpenChange(false)}
              disabled={pending}
              className={isMobile ? "w-full" : undefined}
            >
              Batal
            </Button>
            <Button
              type="submit"
              form={formId}
              variant="primary"
              disabled={pending}
              className={isMobile ? "w-full" : undefined}
            >
              {pending ? "Menyimpan..." : "Simpan keputusan tinjauan"}
            </Button>
          </div>
        </div>
      )}
    >
      {(formId) => (
        <form
          id={formId}
          onSubmit={handleSubmit(handleConfirmReview)}
          noValidate
          className="space-y-4"
        >
          {confirmArchive && asset && onArchive && (
            <MediaReviewArchiveConfirm
              pending={pending}
              onConfirm={() => void onArchive(asset)}
              onCancel={() => setConfirmArchive(false)}
            />
          )}

          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-eligibility`}
              className="block text-sm font-medium text-foreground"
            >
              Keputusan kelayakan privasi
            </label>
            <Controller
              control={control}
              name="eligibleForPublic"
              render={({ field }) => (
                <Select
                  value={field.value ? "PUBLIC" : "INTERNAL"}
                  onValueChange={(value) => field.onChange(value === "PUBLIC")}
                >
                  <SelectTrigger id={`${formId}-eligibility`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="min-w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-2rem)]">
                    <SelectItem value="PUBLIC">
                      Layak tayang di publik (Persetujuan wali terverifikasi)
                    </SelectItem>
                    <SelectItem value="INTERNAL">
                      Hanya arsip internal (Batasi dari galeri publik)
                    </SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-notes`}
              className="block text-sm font-medium text-foreground"
            >
              Catatan tinjauan privasi (opsional)
            </label>
            <Textarea
              id={`${formId}-notes`}
              rows={2}
              placeholder="Catatan hasil pemeriksaan privasi anak..."
              {...register("reviewNotes")}
            />
            {errors.reviewNotes && (
              <p className="text-xs text-danger">
                {errors.reviewNotes.message}
              </p>
            )}
          </div>

          <Controller
            control={control}
            name="subjectStudentIds"
            render={({ field }) => (
              <MediaStudentSelector
                id={`${formId}-students`}
                studentOptions={studentOptions}
                selectedIds={field.value ?? []}
                onChange={field.onChange}
              />
            )}
          />
        </form>
      )}
    </FormBottomSheet>
  );
}
