"use client";

import * as React from "react";
import { History, Lock } from "lucide-react";
import { EmptyState, GenericFilterSelect } from "@/components/compositions";
import {
  DataTable,
  MobileCardList,
  PageHeader,
  SearchToolbar,
  type DataTableColumn,
} from "@/components/patterns";
import { Badge, Button, Icon } from "@/components/ui";
import { useUrlQueryParams } from "@/hooks/use-url-query-params";
import { AUDIT_ENTITY_META, getAuditEntityLabel } from "@/lib/status";
import { formatDateTimeID } from "@/utils/date-formatter";
import {
  AUDIT_ACTION_LABELS,
  type AuditLogItemDTO,
  type AuditLogListResultDTO,
  type AuditSortBy,
  type AuditSortDir,
} from "../types/audit-types";
import { AuditDetailDialog } from "./audit-detail-dialog";

export interface AuditWorkspaceClientProps {
  listResult: AuditLogListResultDTO;
  initialSearch: string;
  initialAction: string;
  initialEntityType: string;
  initialSortBy: AuditSortBy;
  initialSortDir: AuditSortDir;
}

const ACTION_FILTER_OPTIONS = [
  { value: "ALL", label: "Semua peristiwa" },
  ...Object.entries(AUDIT_ACTION_LABELS).map(([code, label]) => ({
    value: code,
    label,
  })),
];

const ENTITY_FILTER_OPTIONS = [
  { value: "ALL", label: "Semua entitas" },
  ...Object.entries(AUDIT_ENTITY_META).map(([code, meta]) => ({
    value: code,
    label: meta.label,
  })),
];

function buildAuditColumns(
  onSelectLog: (log: AuditLogItemDTO) => void
): DataTableColumn<AuditLogItemDTO>[] {
  return [
    {
      id: "timestamp",
      header: "Waktu",
      sortable: true,
      sortKey: "createdAt",
      cell: (row) => (
        <div className="space-y-0.5 whitespace-nowrap">
          <p className="text-xs text-secondary-foreground tabular-nums">
            {formatDateTimeID(row.createdAt)}
          </p>
          {row.syncedAt && (
            <p className="text-[11px] text-muted-foreground">Sinkron offline</p>
          )}
        </div>
      ),
    },
    {
      id: "event",
      header: "Peristiwa",
      sortable: true,
      sortKey: "action",
      cell: (row) => (
        <div className="space-y-0.5 max-w-2xl">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectLog(row);
            }}
            aria-label={`Lihat riwayat audit ${row.actionLabel}`}
            className="text-left text-sm font-medium text-foreground hover:text-primary transition-colors focus-ring rounded-xs cursor-pointer"
          >
            {row.actionLabel}
          </button>
          <p className="text-xs text-secondary-foreground leading-relaxed line-clamp-2">
            {row.description}
          </p>
        </div>
      ),
    },
    {
      id: "entity",
      header: "Entitas",
      sortable: true,
      sortKey: "entityType",
      cell: (row) => (
        <span className="text-xs font-medium text-foreground whitespace-nowrap">
          {getAuditEntityLabel(row.entityType)}
        </span>
      ),
    },
    {
      id: "actor",
      header: "Pelaku",
      sortable: true,
      sortKey: "actor",
      cell: (row) => (
        <span className="text-xs text-foreground whitespace-nowrap">
          {row.actorName}
        </span>
      ),
    },
  ];
}

function renderAuditMobileRow(
  row: AuditLogItemDTO,
  onSelectLog: (log: AuditLogItemDTO) => void
) {
  return (
    <MobileCardList
      title={
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectLog(row);
          }}
          aria-label={`Lihat riwayat audit ${row.actionLabel}`}
          className="text-left text-sm font-semibold text-foreground hover:text-primary transition-colors focus-ring rounded-xs cursor-pointer min-w-0"
        >
          {row.actionLabel}
        </button>
      }
      badge={
        <span className="text-[11px] text-muted-foreground tabular-nums whitespace-nowrap shrink-0">
          {formatDateTimeID(row.createdAt)}
        </span>
      }
      primaryMeta={
        <p className="text-xs text-secondary-foreground">
          <strong className="font-medium text-foreground">
            {row.actorName}
          </strong>{" "}
          · {getAuditEntityLabel(row.entityType)}
          {row.syncedAt ? " · Sinkron offline" : ""}
        </p>
      }
      secondaryMeta={
        <p className="text-xs text-foreground leading-relaxed line-clamp-2">
          {row.description}
        </p>
      }
    />
  );
}

function AuditMobileFilters({
  action,
  entityType,
  onActionChange,
  onEntityChange,
}: {
  action: string;
  entityType: string;
  onActionChange: (value: string) => void;
  onEntityChange: (value: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label
          htmlFor="audit-mobile-action"
          className="block text-xs font-medium text-foreground"
        >
          Jenis peristiwa
        </label>
        <GenericFilterSelect
          id="audit-mobile-action"
          label="Filter jenis peristiwa audit"
          value={action}
          onChange={onActionChange}
          options={ACTION_FILTER_OPTIONS}
          className="w-full"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="audit-mobile-entity"
          className="block text-xs font-medium text-foreground"
        >
          Jenis entitas
        </label>
        <GenericFilterSelect
          id="audit-mobile-entity"
          label="Filter jenis entitas"
          value={entityType}
          onChange={onEntityChange}
          options={ENTITY_FILTER_OPTIONS}
          className="w-full"
        />
      </div>
    </div>
  );
}

export function AuditWorkspaceClient({
  listResult,
  initialSearch,
  initialAction,
  initialEntityType,
  initialSortBy,
  initialSortDir,
}: AuditWorkspaceClientProps) {
  const { updateQuery: updateUrl, pathname, router } = useUrlQueryParams();

  const [searchInput, setSearchInput] = React.useState(initialSearch);
  const [selectedLog, setSelectedLog] = React.useState<AuditLogItemDTO | null>(
    null
  );

  React.useEffect(() => {
    if (searchInput === initialSearch) return;
    const t = window.setTimeout(() => {
      updateUrl({ search: searchInput.trim() || null, page: "1" });
    }, 300);
    return () => window.clearTimeout(t);
  }, [initialSearch, searchInput, updateUrl]);

  const activeFilterCount =
    (initialAction !== "ALL" ? 1 : 0) + (initialEntityType !== "ALL" ? 1 : 0);

  const rangeStart =
    listResult.totalCount === 0
      ? 0
      : (listResult.page - 1) * listResult.pageSize + 1;
  const rangeEnd = Math.min(
    listResult.page * listResult.pageSize,
    listResult.totalCount
  );

  const handleSortChange = (nextKey: string) => {
    const isSameCol = nextKey === initialSortBy;
    const nextDir: AuditSortDir = isSameCol
      ? initialSortDir === "desc"
        ? "asc"
        : "desc"
      : nextKey === "createdAt"
        ? "desc"
        : "asc";

    const isDefault = nextKey === "createdAt" && nextDir === "desc";
    updateUrl({
      sortBy: isDefault ? null : nextKey,
      sortDir: isDefault ? null : nextDir,
      page: "1",
    });
  };

  const handleActionChange = (value: string) =>
    updateUrl({ action: value === "ALL" ? null : value, page: "1" });

  const handleEntityChange = (value: string) =>
    updateUrl({ entityType: value === "ALL" ? null : value, page: "1" });

  const columns = React.useMemo(() => buildAuditColumns(setSelectedLog), []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jejak Audit"
        badge={
          <Badge
            variant="neutral"
            size="sm"
            icon={<Icon icon={Lock} size="xs" aria-hidden="true" />}
          >
            Permanen · Baca-saja
          </Badge>
        }
        description="Catatan permanen atas setiap peristiwa dan perubahan penting di sistem."
      />

      <SearchToolbar
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Cari peristiwa, deskripsi, atau ID..."
        filterCount={activeFilterCount}
        onResetAll={() => {
          setSearchInput("");
          router.push(pathname);
        }}
        resultSummary={
          listResult.totalCount > 0 ? (
            <span>
              Menampilkan{" "}
              <strong className="font-semibold text-foreground tabular-nums">
                {rangeStart}–{rangeEnd}
              </strong>{" "}
              dari{" "}
              <strong className="font-semibold text-foreground tabular-nums">
                {listResult.totalCount}
              </strong>{" "}
              peristiwa
            </span>
          ) : (
            <span>0 peristiwa ditemukan</span>
          )
        }
        desktopFilters={
          <>
            <GenericFilterSelect
              label="Filter jenis peristiwa audit"
              value={initialAction}
              onChange={handleActionChange}
              options={ACTION_FILTER_OPTIONS}
            />
            <GenericFilterSelect
              label="Filter jenis entitas"
              value={initialEntityType}
              onChange={handleEntityChange}
              options={ENTITY_FILTER_OPTIONS}
            />
          </>
        }
        mobileFilterContent={
          <AuditMobileFilters
            action={initialAction}
            entityType={initialEntityType}
            onActionChange={handleActionChange}
            onEntityChange={handleEntityChange}
          />
        }
      />

      <DataTable
        columns={columns}
        data={listResult.items}
        getRowKey={(row) => row.id}
        sortKey={initialSortBy}
        sortDirection={initialSortDir}
        onSortChange={handleSortChange}
        onRowClick={setSelectedLog}
        caption="Tabel jejak audit sistem PMKI"
        renderMobileRow={(row) => renderAuditMobileRow(row, setSelectedLog)}
        emptyState={
          <EmptyState
            icon={History}
            title="Belum ada catatan jejak audit."
            description={
              activeFilterCount > 0 || initialSearch.trim().length > 0
                ? "Tidak ada peristiwa yang sesuai dengan filter atau pencarian saat ini. Atur ulang filter untuk melihat semua catatan."
                : "Peristiwa operasional dan perubahan tata kelola akan tercatat secara otomatis di halaman ini."
            }
          />
        }
      />

      {listResult.totalPages > 1 && (
        <div className="flex items-center justify-between gap-3 pt-2 text-xs text-secondary-foreground">
          <span className="tabular-nums">
            Halaman {listResult.page} dari {listResult.totalPages}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={listResult.page <= 1}
              onClick={() => updateUrl({ page: String(listResult.page - 1) })}
            >
              Sebelumnya
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={listResult.page >= listResult.totalPages}
              onClick={() => updateUrl({ page: String(listResult.page + 1) })}
            >
              Berikutnya
            </Button>
          </div>
        </div>
      )}

      <AuditDetailDialog
        log={selectedLog}
        onClose={() => setSelectedLog(null)}
      />
    </div>
  );
}
