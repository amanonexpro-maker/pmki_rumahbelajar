"use client";

import * as React from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, FolderOpen, Star, Trash2, Upload } from "lucide-react";
import { Badge, Button, Icon, Input } from "@/components/ui";
import { ICON_MAP } from "@/config/icons";
import type { MediaAssetDTO } from "@/features/media";
import {
  confirmPublishingMediaUploadAction,
  createPublishingMediaUploadUrlAction,
} from "../actions/publishing-actions";
import type { PublicationAttachmentInput } from "../validators/publishing-validator";

const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
const MAX_IMAGE_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export interface PublishingDirectMediaFieldProps {
  draftTitle: string;
  draftCategory: string;
  eligibleMedia: MediaAssetDTO[];
  coverMediaId: string;
  attachments: PublicationAttachmentInput[];
  onSelectCover: (mediaId: string) => void;
  onChangeAttachments: (next: PublicationAttachmentInput[]) => void;
}

interface LocalPreviewEntry {
  title: string;
  url: string;
}

function ArchiveQuickPicker({
  availableMedia,
  onPick,
}: {
  availableMedia: MediaAssetDTO[];
  onPick: (mediaId: string, defaultCaption: string) => void;
}) {
  const [query, setQuery] = React.useState("");
  const q = query.trim().toLowerCase();
  const filtered = availableMedia.filter(
    (m) =>
      !q ||
      m.title.toLowerCase().includes(q) ||
      (m.description ?? "").toLowerCase().includes(q)
  );

  return (
    <div className="rounded-control border border-border bg-surface-subtle/60 p-2.5 space-y-2">
      <Input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Cari judul foto di arsip dokumentasi..."
      />
      {filtered.length === 0 ? (
        <p className="text-xs text-muted-foreground py-2 text-center">
          Tidak ada foto arsip yang cocok.
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto">
          {filtered.slice(0, 18).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onPick(m.id, m.description?.slice(0, 240) ?? "")}
              className="flex items-center gap-2 rounded-control border border-border bg-surface p-1.5 text-left hover:border-primary transition-colors cursor-pointer focus-ring"
            >
              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xs bg-surface-subtle flex items-center justify-center">
                {m.signedReadUrl ? (
                  <Image
                    src={m.signedReadUrl}
                    alt={m.title}
                    fill
                    sizes="40px"
                    className="object-cover"
                  />
                ) : (
                  <ICON_MAP.image
                    className="w-4 h-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
              </div>
              <span className="text-[11px] font-medium text-foreground line-clamp-2">
                {m.title}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

async function uploadSingleFileForPublication(
  file: File,
  draftTitle: string,
  draftCategory: string
): Promise<
  | { ok: true; id: string; title: string; previewUrl: string }
  | { ok: false; message: string }
> {
  if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
    return { ok: false, message: "Format foto harus JPEG, PNG, atau WebP." };
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    return { ok: false, message: "Ukuran tiap foto maksimal 10 MB." };
  }

  const urlRes = await createPublishingMediaUploadUrlAction({
    fileName: file.name,
    mimeType: file.type,
    fileSize: file.size,
  });
  if (!urlRes.success) {
    return { ok: false, message: urlRes.error.message };
  }

  const putRes = await fetch(urlRes.data.signedUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!putRes.ok) {
    return { ok: false, message: "Gagal mengunggah foto ke penyimpanan privat." };
  }

  const fallbackTitle =
    draftTitle.trim().length >= 3
      ? draftTitle.trim().slice(0, 140)
      : file.name.replace(/\.[^.]+$/, "").slice(0, 140) ||
        "Dokumentasi kegiatan";

  const confirmRes = await confirmPublishingMediaUploadAction({
    title: fallbackTitle,
    description: null,
    filePath: urlRes.data.filePath,
    mimeType: file.type,
    fileSize: file.size,
    category: draftCategory === "AGENDA" ? "ACARA" : "KEGIATAN",
    capturedDate: new Date().toISOString().slice(0, 10),
  });
  if (!confirmRes.success) {
    return { ok: false, message: confirmRes.error.message };
  }

  return {
    ok: true,
    id: confirmRes.data.id,
    title: confirmRes.data.title,
    previewUrl: URL.createObjectURL(file),
  };
}

function SelectedPhotosList({
  coverMediaId,
  coverInfo,
  attachments,
  resolveMediaInfo,
  onClearCover,
  onPromoteToCover,
  onMoveAttachment,
  onChangeAttachments,
}: {
  coverMediaId: string;
  coverInfo: { title: string; url: string | null } | null;
  attachments: PublicationAttachmentInput[];
  resolveMediaInfo: (id: string) => { title: string; url: string | null };
  onClearCover: () => void;
  onPromoteToCover: (idx: number) => void;
  onMoveAttachment: (idx: number, delta: -1 | 1) => void;
  onChangeAttachments: (next: PublicationAttachmentInput[]) => void;
}) {
  return (
    <>
      {coverMediaId && coverInfo && (
        <div className="flex items-center justify-between gap-3 rounded-control border border-primary/40 bg-primary-soft/20 p-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xs border border-border bg-surface-subtle flex items-center justify-center">
              {coverInfo.url ? (
                <Image
                  src={coverInfo.url}
                  alt={coverInfo.title}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              ) : (
                <ICON_MAP.image
                  className="w-5 h-5 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
            </div>
            <div className="min-w-0 space-y-0.5">
              <Badge
                variant="primary"
                size="sm"
                icon={<Icon icon={Star} size="xs" />}
              >
                Sampul utama
              </Badge>
              <p className="text-xs font-medium text-foreground truncate">
                {coverInfo.title}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClearCover}
            aria-label="Hapus foto sampul utama"
            className="text-danger hover:text-danger"
          >
            <Icon icon={Trash2} size="xs" />
          </Button>
        </div>
      )}

      {attachments.length > 0 && (
        <div className="space-y-2">
          {attachments.map((att, idx) => {
            const info = resolveMediaInfo(att.mediaId);
            return (
              <div
                key={att.mediaId}
                className="flex flex-col sm:flex-row sm:items-center gap-2.5 rounded-control border border-border bg-surface p-2.5"
              >
                <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xs border border-border bg-surface-subtle flex items-center justify-center">
                  {info.url ? (
                    <Image
                      src={info.url}
                      alt={info.title}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  ) : (
                    <ICON_MAP.image
                      className="w-5 h-5 text-muted-foreground"
                      aria-hidden="true"
                    />
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-foreground truncate">
                      Sisipan #{idx + 1} · {info.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => onPromoteToCover(idx)}
                      className="text-[11px] font-medium text-primary hover:underline shrink-0 cursor-pointer"
                    >
                      Jadikan sampul
                    </button>
                  </div>
                  <Input
                    value={att.caption ?? ""}
                    onChange={(e) =>
                      onChangeAttachments(
                        attachments.map((item, i) =>
                          i === idx ? { ...item, caption: e.target.value } : item
                        )
                      )
                    }
                    placeholder={`Keterangan khusus foto sisipan #${idx + 1}...`}
                    maxLength={240}
                  />
                </div>

                <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={idx === 0}
                    onClick={() => onMoveAttachment(idx, -1)}
                    aria-label={`Geser foto sisipan ${idx + 1} ke atas`}
                  >
                    <Icon icon={ArrowUp} size="xs" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={idx === attachments.length - 1}
                    onClick={() => onMoveAttachment(idx, 1)}
                    aria-label={`Geser foto sisipan ${idx + 1} ke bawah`}
                  >
                    <Icon icon={ArrowDown} size="xs" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      onChangeAttachments(
                        attachments.filter((_, i) => i !== idx)
                      )
                    }
                    aria-label={`Hapus foto sisipan ${idx + 1}`}
                    className="text-danger hover:text-danger"
                  >
                    <Icon icon={Trash2} size="xs" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

export function PublishingDirectMediaField({
  draftTitle,
  draftCategory,
  eligibleMedia,
  coverMediaId,
  attachments,
  onSelectCover,
  onChangeAttachments,
}: PublishingDirectMediaFieldProps) {
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [archiveOpen, setArchiveOpen] = React.useState(false);
  const [localPreviews, setLocalPreviews] = React.useState<
    Record<string, LocalPreviewEntry>
  >({});

  const mediaById = React.useMemo(
    () => new Map(eligibleMedia.map((m) => [m.id, m])),
    [eligibleMedia]
  );

  const usedIds = React.useMemo(() => {
    const ids = new Set(attachments.map((a) => a.mediaId));
    if (coverMediaId) ids.add(coverMediaId);
    return ids;
  }, [attachments, coverMediaId]);

  const availableArchive = React.useMemo(
    () => eligibleMedia.filter((m) => !usedIds.has(m.id)),
    [eligibleMedia, usedIds]
  );

  function resolveMediaInfo(mediaId: string) {
    const local = localPreviews[mediaId];
    if (local) return { title: local.title, url: local.url };
    const known = mediaById.get(mediaId);
    if (known) return { title: known.title, url: known.signedReadUrl };
    return { title: "Foto dokumentasi", url: null };
  }

  function addPickedMedia(mediaId: string, defaultCaption = "") {
    if (usedIds.has(mediaId)) return;
    if (!coverMediaId) {
      onSelectCover(mediaId);
    } else if (attachments.length < 12) {
      onChangeAttachments([
        ...attachments,
        { mediaId, caption: defaultCaption },
      ]);
    }
  }

  async function handleFilesChosen(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0 || uploading) return;

    setUploading(true);
    setUploadError(null);
    let nextCover = coverMediaId;
    const nextAttachments = [...attachments];
    const nextLocal: Record<string, LocalPreviewEntry> = {};

    try {
      for (const file of files) {
        const res = await uploadSingleFileForPublication(
          file,
          draftTitle,
          draftCategory
        );
        if (!res.ok) {
          setUploadError(res.message);
          break;
        }
        nextLocal[res.id] = { title: res.title, url: res.previewUrl };
        if (!nextCover) {
          nextCover = res.id;
        } else if (nextAttachments.length < 12) {
          nextAttachments.push({ mediaId: res.id, caption: "" });
        }
      }

      if (Object.keys(nextLocal).length > 0) {
        setLocalPreviews((prev) => ({ ...prev, ...nextLocal }));
        if (nextCover !== coverMediaId) onSelectCover(nextCover);
        onChangeAttachments(nextAttachments);
      }
    } catch {
      setUploadError("Gagal mengunggah foto ke penyimpanan privat.");
    } finally {
      setUploading(false);
    }
  }

  function handlePromoteToCover(attIndex: number) {
    const target = attachments[attIndex];
    if (!target) return;
    const remaining = attachments.filter((_, idx) => idx !== attIndex);
    if (coverMediaId) {
      remaining.unshift({ mediaId: coverMediaId, caption: "" });
    }
    onSelectCover(target.mediaId);
    onChangeAttachments(remaining.slice(0, 12));
  }

  function handleMoveAttachment(index: number, delta: -1 | 1) {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= attachments.length) return;
    const copy = [...attachments];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    onChangeAttachments(copy);
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="block text-xs font-medium text-foreground">
            Foto dokumentasi (sampul &amp; sisipan)
          </span>
          <span className="block text-[11px] text-muted-foreground">
            Unggah langsung dari perangkat. Foto otomatis ditinjau bersama
            naskah dan tersimpan ke Arsip Dokumentasi.
          </span>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => void handleFilesChosen(e)}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            leftIcon={<Icon icon={Upload} size="xs" />}
          >
            {uploading ? "Mengunggah..." : "Unggah foto"}
          </Button>
          {availableArchive.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={uploading}
              onClick={() => setArchiveOpen((prev) => !prev)}
              leftIcon={<Icon icon={FolderOpen} size="xs" />}
            >
              {archiveOpen ? "Tutup arsip" : "Pilih dari arsip"}
            </Button>
          )}
        </div>
      </div>

      {uploadError && (
        <p role="alert" className="text-xs text-danger">
          {uploadError}
        </p>
      )}

      {archiveOpen && (
        <ArchiveQuickPicker
          availableMedia={availableArchive}
          onPick={(id, caption) => addPickedMedia(id, caption)}
        />
      )}

      <SelectedPhotosList
        coverMediaId={coverMediaId}
        coverInfo={coverMediaId ? resolveMediaInfo(coverMediaId) : null}
        attachments={attachments}
        resolveMediaInfo={resolveMediaInfo}
        onClearCover={() => onSelectCover("")}
        onPromoteToCover={handlePromoteToCover}
        onMoveAttachment={handleMoveAttachment}
        onChangeAttachments={onChangeAttachments}
      />
    </div>
  );
}
