"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Users } from "lucide-react";
import { EmptyState, GenericFilterSelect } from "@/components/compositions";
import {
  DataTable,
  MobileCardList,
  SearchToolbar,
  type DataTableColumn,
} from "@/components/patterns";
import { Badge, Button, Icon } from "@/components/ui";
import type { TeacherDirectoryItemDTO } from "../services/teacher-service";
import {
  TeacherFormDialog,
  type TeacherLinkableUserOption,
} from "./teacher-form-dialog";

export interface TeacherManagementSectionProps {
  serviceUnitId: string;
  teachers: TeacherDirectoryItemDTO[];
  assignedClassesByTeacherName?: Map<string, string[]>;
  availableUsers?: TeacherLinkableUserOption[];
  canCreate: boolean;
  canUpdate: boolean;
}

type TeacherSortKey = "status" | "name" | "classes" | "originSchool";
type SortDir = "asc" | "desc";

const STATUS_FILTER_OPTIONS = [
  { value: "ALL", label: "Semua status" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
] as const;

function buildTeacherColumns(
  assignedClassesByTeacherName?: Map<string, string[]>
): DataTableColumn<TeacherDirectoryItemDTO>[] {
  return [
    {
      id: "name",
      header: "Pengajar",
      sortable: true,
      sortKey: "name",
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-foreground">{row.name}</p>
          {row.isCoordinator && (
            <p className="text-[11px] text-primary font-medium">
              Koordinator pengajar
            </p>
          )}
        </div>
      ),
    },
    {
      id: "classes",
      header: "Kelas diampu",
      sortable: true,
      sortKey: "classes",
      cell: (row) => {
        const names = row.active
          ? (assignedClassesByTeacherName?.get(row.name.trim().toLowerCase()) ??
            [])
          : [];
        return (
          <span className="text-xs text-foreground">
            {names.length > 0 ? names.join(", ") : "—"}
          </span>
        );
      },
    },
    {
      id: "originSchool",
      header: "Asal sekolah / instansi",
      sortable: true,
      sortKey: "originSchool",
      cell: (row) => (
        <span className="text-xs text-secondary-foreground">
          {row.originSchool ?? "—"}
        </span>
      ),
    },
    {
      id: "phone",
      header: "Telepon (internal)",
      cell: (row) => (
        <span className="text-xs text-secondary-foreground tabular-nums whitespace-nowrap">
          {row.phone ?? "—"}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      align: "right",
      sortable: true,
      sortKey: "status",
      cell: (row) => (
        <Badge variant={row.active ? "success" : "neutral"} size="sm">
          {row.active ? "Aktif" : "Nonaktif"}
        </Badge>
      ),
    },
  ];
}

function sortTeachersList(
  rows: TeacherDirectoryItemDTO[],
  sortKey: TeacherSortKey,
  sortDir: SortDir,
  assignedMap?: Map<string, string[]>
): TeacherDirectoryItemDTO[] {
  const dir = sortDir === "asc" ? 1 : -1;

  return [...rows].sort((a, b) => {
    if (sortKey === "status") {
      if (a.active !== b.active) {
        // desc = Aktif dulu (default), asc = Nonaktif dulu
        return (a.active ? 1 : 0) > (b.active ? 1 : 0) ? dir : -dir;
      }
      return a.name.localeCompare(b.name, "id");
    }

    if (sortKey === "name") {
      return a.name.localeCompare(b.name, "id") * dir;
    }

    if (sortKey === "originSchool") {
      const aVal = (a.originSchool ?? "").toLowerCase();
      const bVal = (b.originSchool ?? "").toLowerCase();
      if (aVal !== bVal) return aVal.localeCompare(bVal, "id") * dir;
      return a.name.localeCompare(b.name, "id");
    }

    const aClasses = a.active
      ? (assignedMap?.get(a.name.trim().toLowerCase()) ?? []).join(", ")
      : "";
    const bClasses = b.active
      ? (assignedMap?.get(b.name.trim().toLowerCase()) ?? []).join(", ")
      : "";
    if (aClasses !== bClasses) {
      return aClasses.localeCompare(bClasses, "id") * dir;
    }
    return a.name.localeCompare(b.name, "id");
  });
}

export function TeacherManagementSection({
  serviceUnitId,
  teachers,
  assignedClassesByTeacherName,
  availableUsers = [],
  canCreate,
  canUpdate,
}: TeacherManagementSectionProps) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [sortKey, setSortKey] = React.useState<TeacherSortKey>("status");
  const [sortDir, setSortDir] = React.useState<SortDir>("desc");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingTeacher, setEditingTeacher] =
    React.useState<TeacherDirectoryItemDTO | null>(null);

  const activeCount = teachers.filter((t) => t.active).length;

  const filteredAndSorted = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = teachers.filter((row) => {
      if (statusFilter === "ACTIVE" && !row.active) return false;
      if (statusFilter === "INACTIVE" && row.active) return false;
      if (!q) return true;
      const classesText = row.active
        ? (
            assignedClassesByTeacherName?.get(row.name.trim().toLowerCase()) ??
            []
          )
            .join(" ")
            .toLowerCase()
        : "";
      return (
        row.name.toLowerCase().includes(q) ||
        (row.originSchool ?? "").toLowerCase().includes(q) ||
        (row.phone ?? "").toLowerCase().includes(q) ||
        classesText.includes(q)
      );
    });

    return sortTeachersList(
      filtered,
      sortKey,
      sortDir,
      assignedClassesByTeacherName
    );
  }, [teachers, search, statusFilter, sortKey, sortDir, assignedClassesByTeacherName]);

  const columns = React.useMemo(
    () => buildTeacherColumns(assignedClassesByTeacherName),
    [assignedClassesByTeacherName]
  );

  const handleSortChange = (nextKey: string) => {
    const typedKey = nextKey as TeacherSortKey;
    if (typedKey === sortKey) {
      setSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(typedKey);
      setSortDir(typedKey === "status" ? "desc" : "asc");
    }
  };

  const openCreate = () => {
    setEditingTeacher(null);
    setDialogOpen(true);
  };

  const openEdit = (teacher: TeacherDirectoryItemDTO) => {
    if (!canUpdate) return;
    setEditingTeacher(teacher);
    setDialogOpen(true);
  };

  return (
    <section aria-label="Daftar pengajar" className="space-y-4">
      <SearchToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Cari pengajar, asal sekolah, atau kelas..."
        filterCount={statusFilter !== "ALL" ? 1 : 0}
        onResetAll={() => {
          setSearch("");
          setStatusFilter("ALL");
          setSortKey("status");
          setSortDir("desc");
        }}
        resultSummary={
          <span>
            Menampilkan{" "}
            <strong className="font-semibold text-foreground tabular-nums">
              {filteredAndSorted.length}
            </strong>{" "}
            dari{" "}
            <strong className="font-semibold text-foreground tabular-nums">
              {teachers.length}
            </strong>{" "}
            pengajar ({activeCount} aktif)
            {canUpdate ? " · Klik baris untuk mengubah." : ""}
          </span>
        }
        desktopFilters={
          <GenericFilterSelect
            label="Filter status pengajar"
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_FILTER_OPTIONS}
          />
        }
        mobileFilterContent={
          <div className="space-y-1.5">
            <label
              htmlFor="teacher-mobile-status"
              className="block text-xs font-medium text-foreground"
            >
              Status pengajar
            </label>
            <GenericFilterSelect
              id="teacher-mobile-status"
              label="Filter status pengajar"
              value={statusFilter}
              onChange={setStatusFilter}
              options={STATUS_FILTER_OPTIONS}
              className="w-full"
            />
          </div>
        }
        actions={
          canCreate ? (
            <Button
              type="button"
              variant="primary"
              size="sm"
              leftIcon={<Icon icon={UserPlus} size="xs" />}
              onClick={openCreate}
            >
              Tambah pengajar
            </Button>
          ) : undefined
        }
      />

      <DataTable
        columns={columns}
        data={filteredAndSorted}
        getRowKey={(row) => row.id}
        sortKey={sortKey}
        sortDirection={sortDir}
        onSortChange={handleSortChange}
        onRowClick={canUpdate ? openEdit : undefined}
        caption="Daftar pengajar Rumah Belajar PMKI"
        renderMobileRow={(row) => {
          const classesText = row.active
            ? (
                assignedClassesByTeacherName?.get(
                  row.name.trim().toLowerCase()
                ) ?? []
              ).join(", ")
            : "";

          return (
            <MobileCardList
              title={
                <span className="text-sm font-semibold text-foreground">
                  {row.name}
                </span>
              }
              badge={
                <Badge variant={row.active ? "success" : "neutral"} size="sm">
                  {row.active ? "Aktif" : "Nonaktif"}
                </Badge>
              }
              primaryMeta={
                <p className="text-xs text-secondary-foreground">
                  {row.originSchool ?? "Rumah Belajar Griya Asih"}
                  {classesText ? ` · ${classesText}` : ""}
                </p>
              }
              secondaryMeta={
                row.phone ? (
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Telp (internal): {row.phone}
                  </p>
                ) : undefined
              }
            />
          );
        }}
        emptyState={
          <EmptyState
            icon={Users}
            title={
              teachers.length > 0
                ? "Tidak ada pengajar yang sesuai."
                : "Belum ada data pengajar."
            }
            description={
              teachers.length > 0
                ? "Ubah kata kunci pencarian atau atur ulang filter status pengajar."
                : "Tambahkan pengajar untuk mulai mengatur pendampingan kelas."
            }
          />
        }
      />

      {(canCreate || canUpdate) && (
        <TeacherFormDialog
          key={`${editingTeacher?.id ?? "new"}-${dialogOpen ? "open" : "closed"}`}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          serviceUnitId={serviceUnitId}
          teacher={editingTeacher}
          availableUsers={availableUsers}
          onSuccess={() => router.refresh()}
        />
      )}
    </section>
  );
}
