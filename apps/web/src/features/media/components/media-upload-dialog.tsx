"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { DatePicker, FormBottomSheet } from "@/components/patterns";
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/components/ui";
import { useMediaUpload } from "../hooks/use-media-upload";
import {
  MEDIA_CATEGORY_LABELS,
  type MediaStudentOptionDTO,
} from "../types/media-types";
import {
  MEDIA_CATEGORY_VALUES,
  mediaUploadFormSchema,
  type MediaUploadFormValues,
} from "../validators/media-validator";
import { MediaStudentSelector } from "./media-student-selector";

export interface MediaUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentOptions?: MediaStudentOptionDTO[];
  onSuccess: () => void;
  pending?: boolean;
}

function getDefaultValues(): Partial<MediaUploadFormValues> {
  return {
    title: "",
    description: "",
    category: "KEGIATAN",
    capturedDate: new Date().toISOString().slice(0, 10),
    subjectStudentIds: [],
    file: undefined,
  };
}

function MediaUploadFooter({
  formId,
  isMobile,
  isPending,
  onCancel,
}: {
  formId: string;
  isMobile: boolean;
  isPending: boolean;
  onCancel: () => void;
}) {
  return (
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
        onClick={onCancel}
        disabled={isPending}
        className={isMobile ? "w-full" : undefined}
      >
        Batal
      </Button>
      <Button
        type="submit"
        form={formId}
        variant="primary"
        disabled={isPending}
        className={isMobile ? "w-full" : undefined}
      >
        {isPending ? "Mengunggah..." : "Unggah dokumentasi"}
      </Button>
    </div>
  );
}

function MediaFileField({
  formId,
  control,
  errorMessage,
}: {
  formId: string;
  control: ReturnType<typeof useForm<MediaUploadFormValues>>["control"];
  errorMessage?: string;
}) {
  return (
    <div className="space-y-1">
      <label
        htmlFor={`${formId}-file`}
        className="block text-xs font-medium text-foreground"
      >
        Berkas foto (JPEG, PNG, atau WebP · maks. 10 MB)
      </label>
      <Controller
        control={control}
        name="file"
        render={({ field }) => (
          <Input
            id={`${formId}-file`}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            onChange={(e) => {
              const nextFile = e.target.files?.[0];
              field.onChange(nextFile);
            }}
          />
        )}
      />
      {errorMessage && <p className="text-xs text-danger">{errorMessage}</p>}
    </div>
  );
}

export function MediaUploadDialog({
  open,
  onOpenChange,
  studentOptions = [],
  onSuccess,
  pending = false,
}: MediaUploadDialogProps) {
  const { startUpload, isUploading, uploadError, resetError } =
    useMediaUpload();

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MediaUploadFormValues>({
    resolver: zodResolver(mediaUploadFormSchema),
    defaultValues: getDefaultValues(),
  });

  const isPending = pending || isUploading;

  function handleDialogOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      resetError();
      reset(getDefaultValues());
    }
    onOpenChange(nextOpen);
  }

  async function handleFormSubmit(values: MediaUploadFormValues) {
    if (isPending) return;

    const succeeded = await startUpload(values.file, {
      title: values.title,
      description: values.description,
      category: values.category,
      capturedDate: values.capturedDate,
      subjectStudentIds: values.subjectStudentIds ?? [],
    });

    if (succeeded) {
      reset(getDefaultValues());
      onOpenChange(false);
      onSuccess();
    }
  }

  return (
    <FormBottomSheet
      open={open}
      onOpenChange={handleDialogOpenChange}
      title="Unggah dokumentasi"
      description="Berkas disimpan di penyimpanan privat dan wajib melalui tinjauan privasi oleh peninjau lain sebelum dapat tampil di publik."
      footer={(formId, isMobile) => (
        <MediaUploadFooter
          formId={formId}
          isMobile={isMobile}
          isPending={isPending}
          onCancel={() => handleDialogOpenChange(false)}
        />
      )}
    >
      {(formId) => (
        <form
          id={formId}
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
          className="space-y-4"
        >
          {uploadError && (
            <div
              role="alert"
              className="rounded-control border border-danger/30 bg-danger-soft px-3 py-2.5 text-xs text-danger"
            >
              {uploadError}
            </div>
          )}

          <div className="space-y-1">
            <label
              htmlFor={`${formId}-title`}
              className="block text-xs font-medium text-foreground"
            >
              Judul dokumentasi *
            </label>
            <Input
              id={`${formId}-title`}
              placeholder="Contoh: Kegiatan Membaca Bersama Sabtu Ceria"
              {...register("title")}
            />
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
              {errors.category && (
                <p className="text-xs text-danger">{errors.category.message}</p>
              )}
            </div>

            <div className="space-y-1">
              <Controller
                control={control}
                name="capturedDate"
                render={({ field }) => (
                  <DatePicker
                    id={`${formId}-date`}
                    label="Tanggal kegiatan"
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              {errors.capturedDate && (
                <p className="text-xs text-danger">
                  {errors.capturedDate.message}
                </p>
              )}
            </div>
          </div>

          <MediaFileField
            formId={formId}
            control={control}
            errorMessage={errors.file?.message}
          />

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
              placeholder="Konteks kegiatan dan catatan peserta yang terlibat..."
              {...register("description")}
            />
            {errors.description && (
              <p className="text-xs text-danger">
                {errors.description.message}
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
