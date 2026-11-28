"use client";

import * as React from "react";
import Image from "next/image";
import { ICON_MAP } from "@/config/icons";
import type { MediaAssetDTO } from "@/features/media";
import { cn } from "@/lib/cn";

export interface PublishingCoverPickerProps {
  eligibleMedia: MediaAssetDTO[];
  selectedMediaId: string;
  onSelect: (mediaId: string) => void;
}

export function PublishingCoverPicker({
  eligibleMedia,
  selectedMediaId,
  onSelect,
}: PublishingCoverPickerProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-medium text-foreground">
          Foto sampul (kurasi layak publik)
        </label>
        {selectedMediaId && (
          <button
            type="button"
            onClick={() => onSelect("")}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors duration-200"
          >
            Hapus pilihan
          </button>
        )}
      </div>

      <div
        role="radiogroup"
        aria-label="Pilih foto sampul dari dokumentasi yang telah lolos tinjauan privasi"
        className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-52 overflow-y-auto p-1.5 border border-border rounded-control bg-surface-subtle"
      >
        <button
          type="button"
          role="radio"
          aria-checked={!selectedMediaId}
          onClick={() => onSelect("")}
          className={cn(
            "flex flex-col items-center justify-center p-3 rounded-control border text-center transition-colors duration-200 aspect-[4/5] focus-ring",
            !selectedMediaId
              ? "border-primary bg-primary-soft/30 ring-2 ring-primary font-medium text-primary"
              : "border-border bg-surface text-muted-foreground hover:bg-surface hover:text-foreground"
          )}
        >
          <div className="w-8 h-8 rounded-pill bg-surface border border-border flex items-center justify-center mb-1.5">
            <ICON_MAP.tutup
              className="w-4 h-4 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
          <span className="text-xs font-medium">Tanpa sampul</span>
        </button>

        {eligibleMedia.map((m) => {
          const isSelected = selectedMediaId === m.id;
          return (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(m.id)}
              className={cn(
                "group relative flex flex-col rounded-control border overflow-hidden text-left transition-colors duration-200 aspect-[4/5] focus-ring bg-surface",
                isSelected
                  ? "border-primary ring-2 ring-primary"
                  : "border-border hover:border-border-strong"
              )}
            >
              <div className="relative w-full flex-1 bg-surface-subtle overflow-hidden flex items-center justify-center">
                {m.signedReadUrl ? (
                  <Image
                    src={m.signedReadUrl}
                    alt={m.title}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 150px"
                    className="object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                ) : (
                  <ICON_MAP.image
                    className="w-8 h-8 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}

                <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-surface/90 text-success backdrop-blur-xs shadow-xs border border-success/30">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-success shrink-0"
                    aria-hidden="true"
                  />
                  <span>Layak</span>
                </span>

                {isSelected && (
                  <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
                    <ICON_MAP.centang className="w-3 h-3" aria-hidden="true" />
                  </span>
                )}
              </div>

              <div className="p-1.5 bg-surface border-t border-border">
                <p
                  className="text-[11px] font-medium text-foreground truncate"
                  title={m.title}
                >
                  {m.title}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

