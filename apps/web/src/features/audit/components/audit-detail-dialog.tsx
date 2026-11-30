"use client";

import * as React from "react";
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui";
import { getAuditEntityLabel } from "@/lib/status";
import { formatDateTimeID } from "@/utils/date-formatter";
import {
  formatAuditMetadataEntries,
  type AuditLogItemDTO,
} from "../types/audit-types";

export interface AuditDetailDialogProps {
  log: AuditLogItemDTO | null;
  onClose: () => void;
}

export function AuditDetailDialog({ log, onClose }: AuditDetailDialogProps) {
  const metadataEntries = React.useMemo(
    () => (log ? formatAuditMetadataEntries(log.metadata) : []),
    [log]
  );

  return (
    <Dialog
      open={Boolean(log)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="w-[calc(100vw-2rem)] sm:w-[540px] max-w-[540px] h-[540px] max-h-[85vh]">
        <DialogHeader className="shrink-0">
          <DialogTitle>Riwayat Audit</DialogTitle>
          <DialogDescription className="truncate">
            {log?.actionLabel ?? "Rincian catatan peristiwa sistem."}
          </DialogDescription>
        </DialogHeader>

        {log && (
          <DialogBody className="space-y-4">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-muted-foreground">Pelaku</dt>
                <dd className="font-medium text-foreground mt-0.5">
                  {log.actorName}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Entitas</dt>
                <dd className="font-medium text-foreground mt-0.5">
                  {getAuditEntityLabel(log.entityType)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Waktu tercatat</dt>
                <dd className="font-medium text-foreground mt-0.5 tabular-nums">
                  {formatDateTimeID(log.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Status catatan</dt>
                <dd className="font-medium text-foreground mt-0.5">
                  Permanen (tidak dapat diubah)
                </dd>
              </div>
            </dl>

            <div className="rounded-control border border-border-subtle bg-surface-subtle/50 p-3.5">
              <p className="text-[11px] font-medium text-muted-foreground mb-1">
                Ringkasan peristiwa
              </p>
              <p className="text-xs text-foreground leading-relaxed">
                {log.description}
              </p>
            </div>

            {metadataEntries.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-foreground">
                  Rincian konteks
                </h3>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 rounded-control border border-border p-3.5 text-xs">
                  {metadataEntries.map((entry) => (
                    <div key={entry.key} className="min-w-0">
                      <dt className="text-muted-foreground">{entry.label}</dt>
                      <dd className="text-foreground mt-0.5 break-words">
                        {entry.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {log.syncedAt && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-foreground">
                  Jejak sinkronisasi offline
                </h3>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-control border border-border-subtle bg-surface-subtle/40 p-3 text-xs">
                  {log.originalTimestamp && (
                    <div>
                      <dt className="text-muted-foreground">Waktu asal aksi</dt>
                      <dd className="text-foreground mt-0.5 tabular-nums">
                        {formatDateTimeID(log.originalTimestamp)}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-muted-foreground">
                      Waktu sinkronisasi
                    </dt>
                    <dd className="text-foreground mt-0.5 tabular-nums">
                      {formatDateTimeID(log.syncedAt)}
                    </dd>
                  </div>
                </dl>
              </div>
            )}

            <div className="border-t border-border-subtle pt-3">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                <div>
                  <dt className="text-muted-foreground">ID catatan audit</dt>
                  <dd className="font-mono text-secondary-foreground mt-0.5 break-all">
                    {log.id}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">ID entitas</dt>
                  <dd className="font-mono text-secondary-foreground mt-0.5 break-all">
                    {log.entityId}
                  </dd>
                </div>
              </dl>
            </div>
          </DialogBody>
        )}

        <DialogFooter className="shrink-0">
          <Button type="button" variant="secondary" onClick={onClose}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

