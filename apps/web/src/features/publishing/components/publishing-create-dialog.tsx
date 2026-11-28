"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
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
import { ICON_MAP } from "@/config/icons";
import type { MediaAssetDTO } from "@/features/media";
import { PRIVACY_MESSAGES } from "@/lib/messages";
import {
  PUBLICATION_CATEGORY_LABELS,
  type PublicationDTO,
} from "../types/publishing-types";
import {
  clearLocalPublicationDraft,
  loadLocalPublicationDraft,
  saveLocalPublicationDraft,
} from "../utils/publishing-utils";
import {
  createPublicationFormSchema,
  PUBLICATION_CATEGORY_VALUES,
  type CreatePublicationFormValues,
  type PublicationAttachmentInput,
} from "../validators/publishing-validator";
import { PublishingDirectMediaField } from "./publishing-direct-media-field";

export interface PublishingCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingPublication?: PublicationDTO | null;
  eligibleMedia: MediaAssetDTO[];
  onSubmit: (values: CreatePublicationFormValues) => Promise<boolean>;
  pending: boolean;
  modalError: string | null;
  onClearModalError: () => void;
}

const DEFAULT_VALUES: CreatePublicationFormValues = {
  title: "",
  category: "BERITA",
  excerpt: "",
  content: "",
  coverMediaId: "",
  eventDate: "",
  eventLocation: "",
  attachments: [],
};

function DraftRecoveryBanners({
  hasRecoveredDraft,
  draftDismissed,
  clearConfirmOpen,
  onDismiss,
  onOpenConfirm,
  onCancelConfirm,
  onConfirmClear,
}: {
  hasRecoveredDraft: boolean;
  draftDismissed: boolean;
  clearConfirmOpen: boolean;
  onDismiss: () => void;
  onOpenConfirm: () => void;
  onCancelConfirm: () => void;
  onConfirmClear: () => void;
}) {
  return (
    <>
      {hasRecoveredDraft && !draftDismissed && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-control border border-success/30 bg-success-soft px-3.5 py-2.5 text-xs text-success"
        >
          <div className="flex items-center gap-2">
            <ICON_MAP.checkCircle
              className="w-4 h-4 shrink-0"
              aria-hidden="true"
            />
            <span className="font-medium">
              Draf lokal ditemukan dan dipulihkan dari perangkat ini.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onDismiss}
              className="text-xs font-semibold underline hover:text-success/80 transition-colors"
            >
              Lanjutkan edit
            </button>
            <span className="text-success/40">·</span>
            <button
              type="button"
              onClick={onOpenConfirm}
              className="text-xs font-medium text-danger hover:underline transition-colors"
            >
              Hapus draf lokal
            </button>
          </div>
        </div>
      )}

      {clearConfirmOpen && (
        <div className="rounded-control border border-danger/30 bg-danger-soft p-3 text-xs text-danger space-y-2">
          <p className="font-medium">
            Hapus draf lokal ini? Naskah yang belum disimpan ke server akan
            hilang.
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={onConfirmClear}
            >
              Ya, hapus draf
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onCancelConfirm}
            >
              Batal
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

function PublishingFormFields({
  formId,
  control,
  register,
  errors,
  draftTitle,
  category,
  eligibleMedia,
  coverMediaId,
  attachments,
  onSelectCover,
  onChangeAttachments,
}: {
  formId: string;
  control: ReturnType<typeof useForm<CreatePublicationFormValues>>["control"];
  register: ReturnType<typeof useForm<CreatePublicationFormValues>>["register"];
  errors: ReturnType<
    typeof useForm<CreatePublicationFormValues>
  >["formState"]["errors"];
  draftTitle: string;
  category: string;
  eligibleMedia: MediaAssetDTO[];
  coverMediaId: string;
  attachments: PublicationAttachmentInput[];
  onSelectCover: (id: string) => void;
  onChangeAttachments: (next: PublicationAttachmentInput[]) => void;
}) {
  return (
    <>
      <div className="space-y-1">
        <label
          htmlFor={`${formId}-title`}
          className="block text-xs font-medium text-foreground"
        >
          Judul konten *
        </label>
        <Input
          id={`${formId}-title`}
          placeholder="Contoh: Semangat Belajar Matematika Sabtu Ceria di Griya Asih"
          {...register("title")}
        />
        {errors.title && (
          <p className="text-xs text-danger">{errors.title.message}</p>
        )}
      </div>

      <div className="space-y-1">
        <label
          htmlFor={`${formId}-category`}
          className="block text-xs font-medium text-foreground"
        >
          Kategori *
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
                {PUBLICATION_CATEGORY_VALUES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {PUBLICATION_CATEGORY_LABELS[cat]}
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

      {category === "AGENDA" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-control border border-border bg-surface-subtle/50 p-3">
          <div className="space-y-1">
            <Controller
              control={control}
              name="eventDate"
              render={({ field }) => (
                <DatePicker
                  id={`${formId}-event-date`}
                  label="Tanggal agenda"
                  value={field.value ?? ""}
                  onChange={field.onChange}
                />
              )}
            />
            {errors.eventDate && (
              <p className="text-xs text-danger">{errors.eventDate.message}</p>
            )}
          </div>
          <div className="space-y-1">
            <label
              htmlFor={`${formId}-event-loc`}
              className="block text-xs font-medium text-foreground"
            >
              Lokasi kegiatan (opsional)
            </label>
            <Input
              id={`${formId}-event-loc`}
              placeholder="Contoh: Aula Rumah Belajar Griya Asih"
              {...register("eventLocation")}
            />
          </div>
        </div>
      )}

      <PublishingDirectMediaField
        draftTitle={draftTitle}
        draftCategory={category}
        eligibleMedia={eligibleMedia}
        coverMediaId={coverMediaId}
        attachments={attachments}
        onSelectCover={onSelectCover}
        onChangeAttachments={onChangeAttachments}
      />

      <div className="space-y-1">
        <label
          htmlFor={`${formId}-excerpt`}
          className="block text-xs font-medium text-foreground"
        >
          Ringkasan singkat (opsional)
        </label>
        <Input
          id={`${formId}-excerpt`}
          placeholder="Ringkasan 1–2 kalimat untuk kartu berita publik..."
          {...register("excerpt")}
        />
        {errors.excerpt && (
          <p className="text-xs text-danger">{errors.excerpt.message}</p>
        )}
      </div>

      <div className="space-y-1">
        <label
          htmlFor={`${formId}-content`}
          className="block text-xs font-medium text-foreground"
        >
          Isi naskah publikasi *
        </label>
        <Textarea
          id={`${formId}-content`}
          rows={5}
          placeholder="Tuliskan isi berita atau cerita kegiatan dengan bahasa hangat dan menghormati privasi peserta didik..."
          {...register("content")}
        />
        {errors.content && (
          <p className="text-xs text-danger">{errors.content.message}</p>
        )}
      </div>
    </>
  );
}

export function PublishingCreateDialog({
  open,
  onOpenChange,
  editingPublication,
  eligibleMedia,
  onSubmit,
  pending,
  modalError,
  onClearModalError,
}: PublishingCreateDialogProps) {
  const isEditing = Boolean(editingPublication);
  const [initialDraft] = React.useState(() =>
    isEditing ? null : loadLocalPublicationDraft()
  );
  const [hasRecoveredDraft, setHasRecoveredDraft] = React.useState(() =>
    Boolean(!isEditing && initialDraft)
  );
  const [draftDismissed, setDraftDismissed] = React.useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = React.useState(false);

  const defaultValues: CreatePublicationFormValues = editingPublication
    ? {
        title: editingPublication.title,
        category: editingPublication.category,
        excerpt: editingPublication.excerpt ?? "",
        content: editingPublication.content,
        coverMediaId: editingPublication.coverMediaId ?? "",
        eventDate: editingPublication.eventDate ?? "",
        eventLocation: editingPublication.eventLocation ?? "",
        attachments: (editingPublication.attachments ?? []).map((att) => ({
          mediaId: att.mediaId,
          caption: att.caption ?? "",
        })),
      }
    : initialDraft
      ? {
          title: initialDraft.title ?? "",
          category: initialDraft.category ?? "BERITA",
          excerpt: initialDraft.excerpt ?? "",
          content: initialDraft.content ?? "",
          coverMediaId: initialDraft.coverMediaId ?? "",
          eventDate: "",
          eventLocation: "",
          attachments: [],
        }
      : DEFAULT_VALUES;

  const {
    control,
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CreatePublicationFormValues>({
    resolver: zodResolver(createPublicationFormSchema),
    defaultValues,
  });

  const watchedValues = useWatch({ control });
  const coverMediaId = watchedValues.coverMediaId ?? "";
  const category = watchedValues.category ?? "BERITA";
  const attachments = (watchedValues.attachments ??
    []) as PublicationAttachmentInput[];

  React.useEffect(() => {
    if (isEditing) return;
    const titleVal = watchedValues.title ?? "";
    const contentVal = watchedValues.content ?? "";
    const excerptVal = watchedValues.excerpt ?? "";
    if (!titleVal.trim() && !contentVal.trim() && !excerptVal.trim()) return;

    const timer = window.setTimeout(() => {
      saveLocalPublicationDraft({
        title: titleVal,
        category: watchedValues.category ?? "BERITA",
        excerpt: excerptVal,
        content: contentVal,
        coverMediaId: watchedValues.coverMediaId ?? "",
      });
    }, 600);

    return () => window.clearTimeout(timer);
  }, [isEditing, watchedValues]);

  function handleClearDraft() {
    clearLocalPublicationDraft();
    reset(DEFAULT_VALUES);
    setHasRecoveredDraft(false);
    setDraftDismissed(true);
    setClearConfirmOpen(false);
    onClearModalError();
  }

  async function handleFormSubmit(values: CreatePublicationFormValues) {
    if (pending) return;
    const succeeded = await onSubmit(values);
    if (succeeded && !isEditing) {
      clearLocalPublicationDraft();
      reset(DEFAULT_VALUES);
      setHasRecoveredDraft(false);
    }
  }

  return (
    <FormBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Ubah draft konten" : "Tambah draft konten"}
      description={
        isEditing
          ? `Perbarui naskah draft konten publikasi sebelum diajukan ke tinjauan privasi. ${PRIVACY_MESSAGES.auditLogged}`
          : `Tulis draft konten baru. Konten wajib melalui tinjauan privasi sebelum diterbitkan. ${PRIVACY_MESSAGES.auditLogged}`
      }
      dialogClassName="max-w-2xl"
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
            onClick={() => onOpenChange(false)}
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
            {pending
              ? "Menyimpan..."
              : isEditing
                ? "Simpan perubahan"
                : "Simpan draft konten"}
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
          {!isEditing && (
            <DraftRecoveryBanners
              hasRecoveredDraft={hasRecoveredDraft}
              draftDismissed={draftDismissed}
              clearConfirmOpen={clearConfirmOpen}
              onDismiss={() => setDraftDismissed(true)}
              onOpenConfirm={() => setClearConfirmOpen(true)}
              onCancelConfirm={() => setClearConfirmOpen(false)}
              onConfirmClear={handleClearDraft}
            />
          )}

          {modalError && (
            <div
              role="alert"
              className="rounded-control border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger"
            >
              {modalError}
            </div>
          )}

          <PublishingFormFields
            formId={formId}
            control={control}
            register={register}
            errors={errors}
            draftTitle={watchedValues.title ?? ""}
            category={category}
            eligibleMedia={eligibleMedia}
            coverMediaId={coverMediaId}
            attachments={attachments}
            onSelectCover={(id) => setValue("coverMediaId", id)}
            onChangeAttachments={(next) => setValue("attachments", next)}
          />
        </form>
      )}
    </FormBottomSheet>
  );
}
