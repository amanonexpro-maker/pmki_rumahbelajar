"use client";

import * as React from "react";
import Image from "next/image";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { DatePicker, FormBottomSheet } from "@/components/patterns";
import {
  Button,
  Icon,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/components/ui";
import { ICON_MAP } from "@/config/icons";
import { PRIVACY_MESSAGES } from "@/lib/messages";
import { formatDateID } from "@/utils/date-formatter";
import {
  MEDIA_CATEGORY_LABELS,
  MEDIA_PUBLIC_SCOPE_LABELS,
  type MediaAssetDTO,
  type MediaPublicScopeCode,
  type MediaStudentOptionDTO,
} from "../types/media-types";
import {
  MEDIA_CATEGORY_VALUES,
  MEDIA_PUBLIC_SCOPE_VALUES,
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

function MediaReviewMetadataFields({
  formId,
  control,
  register,
  errors,
}: {
  formId: string;
  control: ReturnType<typeof useForm<MediaReviewFormValues>>["control"];
  register: ReturnType<typeof useForm<MediaReviewFormValues>>["register"];
  errors: ReturnType<typeof useForm<MediaReviewFormValues>>["formState"]["errors"];
}) {
  return (
    <>
      <div className="space-y-1">
        <label
          htmlFor={`${formId}-title`}
          className="block text-xs font-medium text-foreground"
        >
          Judul dokumentasi *
        </label>
        <Input id={`${formId}-title`} {...register("title")} />
        {errors.title && (
          <p className="text-xs text-danger">{errors.title.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label
            htmlFor={`${formId}-category`}
            className="block text-xs font-medium text-foreground"
          >
            Kategori dokumentasi *
          </label>
          <Controller
            control={control}
            name="category"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id={`${formId}-category`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="min-w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-2rem)]">
                  {MEDIA_CATEGORY_VALUES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {MEDIA_CATEGORY_LABELS[cat]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>

        <div className="space-y-1">
          <Controller
            control={control}
            name="capturedDate"
            render={({ field }) => (
              <DatePicker
                id={`${formId}-date`}
                label="Tanggal kegiatan"
                value={field.value ?? ""}
                onChange={field.onChange}
              />
            )}
          />
        </div>
      </div>

      <div className="space-y-1">
        <label
          htmlFor={`${formId}-desc`}
          className="block text-xs font-medium text-foreground"
        >
          Keterangan dokumentasi (opsional)
        </label>
        <Textarea
          id={`${formId}-desc`}
          rows={2}
          placeholder="Konteks kegiatan (hindari menuliskan nama lengkap anak)..."
          {...register("description")}
        />
        {errors.description && (
          <p className="text-xs text-danger">{errors.description.message}</p>
        )}
      </div>
    </>
  );
}

function getReviewDefaultValues(
  asset: MediaAssetDTO | null
): MediaReviewFormValues {
  const initialScope: MediaPublicScopeCode = asset?.privacyReviewed
    ? (asset.publicScope ??
      (asset.eligibleForPublic ? "GALLERY_AND_PUBLICATION" : "INTERNAL"))
    : "GALLERY_AND_PUBLICATION";

  return {
    publicScope: initialScope,
    title: asset?.title ?? "",
    description: asset?.description ?? "",
    category: asset?.category ?? "KEGIATAN",
    capturedDate: asset?.capturedDate ?? "",
    subjectStudentIds: asset?.subjectStudentIds ?? [],
    reviewNotes: "",
  };
}

function MediaReviewPreviewImage({ asset }: { asset: MediaAssetDTO | null }) {
  if (asset?.signedReadUrl) {
    return (
      <div className="relative h-48 sm:h-56 w-full overflow-hidden rounded-control border border-border bg-surface-subtle flex items-center justify-center">
        <Image
          src={asset.signedReadUrl}
          alt={asset.title}
          fill
          sizes="(max-width: 768px) 100vw, 540px"
          className="object-contain"
        />
      </div>
    );
  }
  return (
    <div className="h-32 w-full rounded-control border border-border bg-surface-subtle flex items-center justify-center">
      <Icon icon={ICON_MAP.image} size="md" className="text-muted-foreground" />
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
    defaultValues: getReviewDefaultValues(asset),
  });

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setConfirmArchive(false);
      reset(getReviewDefaultValues(null));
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
            {asset.uploadedByName
              ? `Diunggah oleh ${asset.uploadedByName} (${formatDateID(asset.createdAt)}). `
              : ""}
            Tentukan tujuan tayang dan pastikan privasi peserta didik terjaga.{" "}
            {PRIVACY_MESSAGES.auditLogged}
          </>
        ) : undefined
      }
      dialogClassName="max-w-xl"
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

          <MediaReviewPreviewImage asset={asset} />

          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-scope`}
              className="block text-xs font-medium text-foreground"
            >
              Tujuan tayang &amp; kelayakan privasi *
            </label>
            <Controller
              control={control}
              name="publicScope"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id={`${formId}-scope`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="min-w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-2rem)]">
                    {MEDIA_PUBLIC_SCOPE_VALUES.map((scope) => (
                      <SelectItem key={scope} value={scope}>
                        {MEDIA_PUBLIC_SCOPE_LABELS[scope]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <MediaReviewMetadataFields
            formId={formId}
            control={control}
            register={register}
            errors={errors}
          />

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

          <div className="space-y-1">
            <label
              htmlFor={`${formId}-notes`}
              className="block text-xs font-medium text-foreground"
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
        </form>
      )}
    </FormBottomSheet>
  );
}
