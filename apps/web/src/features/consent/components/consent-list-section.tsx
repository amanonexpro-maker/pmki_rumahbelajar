"use client";

import * as React from "react";
import { ChevronRight, ShieldAlert } from "lucide-react";
import { EmptyState, StatusBadge } from "@/components/compositions";
import { DataTable, type DataTableColumn } from "@/components/patterns";
import { Badge, Button, Icon } from "@/components/ui";
import type { StudentConsentRecordDTO } from "../types/consent-types";

export interface ConsentListSectionProps {
  paginatedConsents: StudentConsentRecordDTO[];
  safePage: number;
  totalPages: number;
  hasActiveFilters: boolean;
  onSelectConsent: (item: StudentConsentRecordDTO) => void;
  onResetFilters: () => void;
  onPageChange: (nextPage: number) => void;
}

function buildConsentColumns(
  onSelectConsent: (item: StudentConsentRecordDTO) => void
): DataTableColumn<StudentConsentRecordDTO>[] {
  return [
    {
      id: "student",
      header: "Peserta didik",
      cell: (row) => (
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectConsent(row);
              }}
              aria-label={`Tinjau dan kelola persetujuan ${row.studentFullName}`}
              className="font-semibold text-foreground hover:text-primary text-left cursor-pointer focus-ring rounded-xs"
            >
              {row.studentFullName}
            </button>
            {row.personalDataConsent === "REVOKED" && (
              <Badge variant="danger" size="sm">
                Data dicabut
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground font-mono">
            {row.studentRegistrationNumber} · {row.studentEducationLevelLabel}
          </p>
        </div>
      ),
    },
    {
      id: "personal-data",
      header: "Persetujuan data",
      cell: (row) => (
        <StatusBadge domain="consent" status={row.personalDataConsent} />
      ),
    },
    {
      id: "photo-video",
      header: "Foto & video",
      cell: (row) => (
        <StatusBadge domain="consent" status={row.photoVideoConsent} />
      ),
    },
    {
      id: "open",
      header: "",
      align: "right",
      className: "w-10",
      cell: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectConsent(row);
          }}
          aria-label={`Tinjau persetujuan ${row.studentFullName}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-control text-muted-foreground hover:text-foreground hover:bg-surface-subtle transition-colors cursor-pointer focus-ring"
        >
          <Icon icon={ChevronRight} size="sm" />
        </button>
      ),
    },
  ];
}

export function ConsentListSection({
  paginatedConsents,
  safePage,
  totalPages,
  hasActiveFilters,
  onSelectConsent,
  onResetFilters,
  onPageChange,
}: ConsentListSectionProps) {
  const columns = React.useMemo(
    () => buildConsentColumns(onSelectConsent),
    [onSelectConsent]
  );

  return (
    <div className="space-y-3">
      <DataTable
        columns={columns}
        data={paginatedConsents}
        getRowKey={(row) => row.id}
        onRowClick={onSelectConsent}
        caption="Daftar persetujuan data dan foto/video peserta didik"
        renderMobileRow={(row) => (
          <button
            type="button"
            onClick={() => onSelectConsent(row)}
            aria-label={`Tinjau dan kelola persetujuan ${row.studentFullName}`}
            className="w-full rounded-card border border-border bg-surface p-3.5 text-left space-y-2.5 hover:border-border-strong hover:bg-surface-subtle/40 transition-colors cursor-pointer focus-ring"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-sm text-foreground truncate">
                  {row.studentFullName}
                </p>
                <p className="text-[11px] font-mono text-muted-foreground">
                  {row.studentRegistrationNumber} ·{" "}
                  {row.studentEducationLevelLabel}
                </p>
              </div>
              <Icon
                icon={ChevronRight}
                size="sm"
                className="text-muted-foreground shrink-0 mt-0.5"
              />
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 border-t border-border-subtle text-xs">
              <span className="inline-flex items-center gap-1.5">
                <span className="text-muted-foreground">Data:</span>
                <StatusBadge domain="consent" status={row.personalDataConsent} />
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="text-muted-foreground">Foto &amp; video:</span>
                <StatusBadge domain="consent" status={row.photoVideoConsent} />
              </span>
            </div>
          </button>
        )}
        emptyState={
          <EmptyState
            icon={ShieldAlert}
            title="Catatan persetujuan tidak ditemukan."
            description={
              hasActiveFilters
                ? "Tidak ada catatan yang sesuai dengan pencarian atau filter. Atur ulang filter untuk melihat semua catatan."
                : "Catatan persetujuan terbentuk secara otomatis saat pendaftaran peserta didik diterima."
            }
            action={
              hasActiveFilters ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={onResetFilters}
                >
                  Tampilkan semua catatan
                </Button>
              ) : undefined
            }
          />
        }
      />

      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-3 pt-1">
          <p className="text-xs text-muted-foreground">
            Halaman {safePage} dari {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => onPageChange(Math.max(1, safePage - 1))}
            >
              Sebelumnya
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
            >
              Berikutnya
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
