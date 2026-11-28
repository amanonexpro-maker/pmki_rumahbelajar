"use client";

import * as React from "react";
import { Info } from "lucide-react";
import { StatusBadge } from "@/components/compositions";
import {
  Icon,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui";

export interface ConsentStatusInfoPopoverProps {
  align?: "start" | "center" | "end";
}

/**
 * Non-intrusive info icon popover explaining the 3 canonical consent statuses (Doc 10 §7).
 * Works cleanly on both desktop click and mobile touch without cluttering the UI.
 */
export function ConsentStatusInfoPopover({
  align = "end",
}: ConsentStatusInfoPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Penjelasan arti status persetujuan"
          title="Penjelasan arti status persetujuan"
          className="inline-flex h-8 w-8 items-center justify-center rounded-control text-muted-foreground hover:text-foreground hover:bg-surface-subtle transition-colors cursor-pointer focus-ring shrink-0"
        >
          <Icon icon={Info} size="sm" />
        </button>
      </PopoverTrigger>
      <PopoverContent align={align} className="w-80 space-y-3 p-3.5 text-xs">
        <p className="font-semibold text-foreground">
          Arti status persetujuan
        </p>
        <ul className="space-y-2.5 text-secondary-foreground leading-relaxed">
          <li className="space-y-1">
            <div>
              <StatusBadge domain="consent" status="GRANTED" />
            </div>
            <p>Izin aktif diberikan oleh orang tua/wali.</p>
          </li>
          <li className="space-y-1">
            <div>
              <StatusBadge domain="consent" status="DENIED" />
            </div>
            <p>
              Tidak diberi izin sejak awal pendaftaran (normal, tidak perlu
              penarikan konten lama).
            </p>
          </li>
          <li className="space-y-1">
            <div>
              <StatusBadge domain="consent" status="REVOKED" />
            </div>
            <p>
              Sebelumnya disetujui, lalu ditarik kembali oleh wali (memblokir
              publikasi &amp; perlu tinjauan konten lama).
            </p>
          </li>
        </ul>
      </PopoverContent>
    </Popover>
  );
}

