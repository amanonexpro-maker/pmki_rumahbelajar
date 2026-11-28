"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { PublishingAttachmentsPicker } from "./publishing-attachments-picker";
import { PublishingCoverPicker } from "./publishing-cover-picker";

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
              Draf lokal ditemukan. Konten telah dipulihkan dari perangkat ini.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onDismiss}
              className="text-xs font-semibold underline hover:text-success/80 transition-colors duration-200"
            >
              Lanjutkan edit
            </button>
            <span className="text-success/40">·</span>
            <button
              type="button"
              onClick={onOpenConfirm}
              className="text-xs font-medium text-danger hover:underline transition-colors duration-200"
            >
              Mulai baru (hapus draf)
            </button>
          </div>
        </div>
      )}

      {clearConfirmOpen && (
        <div className="rounded-control border border-danger/30 bg-danger-soft p-3 text-xs text-danger space-y-2">
          <p className="font-medium">
            Apakah Anda yakin ingin menghapus draf lokal ini? Naskah yang belum
            disimpan akan hilang.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onConfirmClear}
              className="px-3 py-1 bg-danger text-danger-foreground rounded-control text-xs font-medium hover:bg-danger-hover transition-colors duration-200"
            >
              Ya, hapus draf
            </button>
            <button
              type="button"
              onClick={onCancelConfirm}
              className="px-3 py-1 bg-surface border border-border text-foreground rounded-control text-xs font-medium hover:bg-surface-subtle transition-colors duration-200"
            >
              Batal
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function PublishingFormFields({
  control,
  register,
  errors,
  eligibleMedia,
  coverMediaId,
  attachments,
  onSelectCover,
  onChangeAttachments,
}: {
  control: ReturnType<typeof useForm<CreatePublicationFormValues>>["control"];
  register: ReturnType<typeof useForm<CreatePublicationFormValues>>["register"];
  errors: ReturnType<
    typeof useForm<CreatePublicationFormValues>
  >["formState"]["errors"];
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
          htmlFor="pub-title"
          className="block text-xs font-medium text-foreground"
        >
          Judul konten *
        </label>
        <Input
          id="pub-title"
          placeholder="Contoh: Semangat Belajar Matematika Sabtu Ceria di Griya Asih"
          {...register("title")}
        />
        {errors.title && (
          <p className="text-xs text-danger">{errors.title.message}</p>
        )}
      </div>

      <div className="space-y-1">
        <label
          htmlFor="pub-category"
          className="block text-xs font-medium text-foreground"
        >
          Kategori *
        </label>
        <Controller
          control={control}
          name="category"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="pub-category">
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

      <PublishingCoverPicker
        eligibleMedia={eligibleMedia}
        selectedMediaId={coverMediaId}
        onSelect={onSelectCover}
      />

      <PublishingAttachmentsPicker
        eligibleMedia={eligibleMedia}
        attachments={attachments}
        onChange={onChangeAttachments}
      />

      <div className="space-y-1">
        <label
          htmlFor="pub-excerpt"
          className="block text-xs font-medium text-foreground"
        >
          Ringkasan singkat (opsional)
        </label>
        <Input
          id="pub-excerpt"
          placeholder="Ringkasan 1–2 kalimat untuk kartu berita publik..."
          {...register("excerpt")}
        />
        {errors.excerpt && (
          <p className="text-xs text-danger">{errors.excerpt.message}</p>
        )}
      </div>

      <div className="space-y-1">
        <label
          htmlFor="pub-content"
          className="block text-xs font-medium text-foreground"
        >
          Isi naskah publikasi *
        </label>
        <Textarea
          id="pub-content"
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
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <PublishingCreateForm
          key={editingPublication?.id ?? "new-draft"}
          onOpenChange={onOpenChange}
          editingPublication={editingPublication}
          eligibleMedia={eligibleMedia}
          onSubmit={onSubmit}
          pending={pending}
          modalError={modalError}
          onClearModalError={onClearModalError}
        />
      )}
    </Dialog>
  );
}

function PublishingCreateForm({
  onOpenChange,
  editingPublication,
  eligibleMedia,
  onSubmit,
  pending,
  modalError,
  onClearModalError,
}: Omit<PublishingCreateDialogProps, "open">) {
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
    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <DialogTitle>
            {isEditing ? "Ubah draft konten" : "Tambah draft konten"}
          </DialogTitle>
          {!isEditing && hasRecoveredDraft && (
            <button
              type="button"
              onClick={() => setClearConfirmOpen(true)}
              className="text-xs text-muted-foreground hover:text-danger transition-colors duration-200 inline-flex items-center gap-1"
            >
              <ICON_MAP.trash className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Bersihkan draf lokal</span>
            </button>
          )}
        </div>
        <DialogDescription>
          {isEditing
            ? `Perbarui naskah draft konten publikasi sebelum diajukan ke tinjauan privasi. ${PRIVACY_MESSAGES.auditLogged}`
            : `Tulis draft konten publikasi baru. Konten akan berstatus Draft konten dan wajib melalui Tinjauan privasi sebelum dapat diterbitkan. ${PRIVACY_MESSAGES.auditLogged}`}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate>
        <DialogBody className="space-y-4">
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
            control={control}
            register={register}
            errors={errors}
            eligibleMedia={eligibleMedia}
            coverMediaId={coverMediaId}
            attachments={attachments}
            onSelectCover={(id) => setValue("coverMediaId", id)}
            onChangeAttachments={(next) => setValue("attachments", next)}
          />
        </DialogBody>

        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={pending}
          >
            Batal
          </Button>
          <Button type="submit" variant="primary" disabled={pending}>
            {pending
              ? "Menyimpan..."
              : isEditing
                ? "Simpan perubahan"
                : "Simpan draft konten"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
