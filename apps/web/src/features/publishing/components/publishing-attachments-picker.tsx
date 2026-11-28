"use client";

import * as React from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button, Icon, Input } from "@/components/ui";
import { ICON_MAP } from "@/config/icons";
import type { MediaAssetDTO } from "@/features/media";
import type { PublicationAttachmentInput } from "../validators/publishing-validator";

export interface PublishingAttachmentsPickerProps {
  eligibleMedia: MediaAssetDTO[];
  attachments: PublicationAttachmentInput[];
  onChange: (next: PublicationAttachmentInput[]) => void;
}

export function PublishingAttachmentsPicker({
  eligibleMedia,
  attachments,
  onChange,
}: PublishingAttachmentsPickerProps) {
  const mediaById = React.useMemo(
    () => new Map(eligibleMedia.map((m) => [m.id, m])),
    [eligibleMedia]
  );
  const selectedIds = React.useMemo(
    () => new Set(attachments.map((a) => a.mediaId)),
    [attachments]
  );
  const availableOptions = eligibleMedia.filter(
    (m) => !selectedIds.has(m.id)
  );

  function handleAdd(mediaId: string) {
    if (attachments.length >= 12 || selectedIds.has(mediaId)) return;
    const asset = mediaById.get(mediaId);
    onChange([
      ...attachments,
      { mediaId, caption: asset?.description?.slice(0, 240) ?? "" },
    ]);
  }

  function handleRemove(index: number) {
    onChange(attachments.filter((_, idx) => idx !== index));
  }

  function handleMove(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= attachments.length) return;
    const copy = [...attachments];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    onChange(copy);
  }

  function handleCaptionChange(index: number, caption: string) {
    onChange(
      attachments.map((att, idx) =>
        idx === index ? { ...att, caption } : att
      )
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-medium text-foreground">
          Foto sisipan &amp; keterangan khusus (opsional, maks. 12 foto)
        </label>
        <span className="text-[11px] text-muted-foreground tabular-nums">
          {attachments.length}/12 dipilih
        </span>
      </div>

      {attachments.length > 0 && (
        <div className="space-y-2">
          {attachments.map((att, idx) => {
            const media = mediaById.get(att.mediaId);
            const isIneligible = !media;

            return (
              <div
                key={att.mediaId}
                className="flex flex-col sm:flex-row sm:items-center gap-2.5 rounded-control border border-border bg-surface p-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xs border border-border bg-surface-subtle flex items-center justify-center">
                    {media?.signedReadUrl ? (
                      <Image
                        src={media.signedReadUrl}
                        alt={media.title}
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
                  <div className="min-w-0 flex-1 sm:hidden">
                    <p className="text-xs font-medium text-foreground truncate">
                      {media?.title ?? "Dokumentasi tidak lagi layak publik"}
                    </p>
                  </div>
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <p className="hidden sm:block text-xs font-medium text-foreground truncate">
                    {media?.title ?? "Dokumentasi tidak lagi layak publik"}
                  </p>
                  {isIneligible && (
                    <p className="text-[11px] text-danger font-medium">
                      Tidak lagi layak publik atau diarsipkan — hapus lampiran
                      ini sebelum menerbitkan.
                    </p>
                  )}
                  <Input
                    value={att.caption ?? ""}
                    onChange={(e) => handleCaptionChange(idx, e.target.value)}
                    placeholder={`Keterangan foto ${idx + 1} (opsional)...`}
                    maxLength={240}
                  />
                </div>

                <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    aria-label={`Geser foto ${idx + 1} ke atas`}
                  >
                    <Icon icon={ArrowUp} size="xs" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={idx === attachments.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    aria-label={`Geser foto ${idx + 1} ke bawah`}
                  >
                    <Icon icon={ArrowDown} size="xs" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemove(idx)}
                    aria-label={`Hapus foto sisipan ${idx + 1}`}
                    className="text-danger hover:text-danger hover:bg-danger-soft/50"
                  >
                    <Icon icon={Trash2} size="xs" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {availableOptions.length > 0 && attachments.length < 12 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-36 overflow-y-auto p-1.5 rounded-control border border-border bg-surface-subtle">
          {availableOptions.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => handleAdd(m.id)}
              className="group flex items-center gap-2 rounded-control border border-border bg-surface p-1.5 text-left hover:border-primary transition-colors focus-ring"
            >
              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xs bg-surface-subtle flex items-center justify-center">
                {m.signedReadUrl ? (
                  <Image
                    src={m.signedReadUrl}
                    alt={m.title}
                    fill
                    sizes="36px"
                    className="object-cover"
                  />
                ) : (
                  <ICON_MAP.image
                    className="w-4 h-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-foreground truncate">
                  {m.title}
                </p>
                <span className="inline-flex items-center gap-0.5 text-[10px] text-primary font-medium">
                  <Icon icon={Plus} size="xs" />
                  <span>Sisipkan</span>
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

