"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Building2, Plus } from "lucide-react";
import { EmptyState, GenericFilterSelect } from "@/components/compositions";
import { SearchToolbar } from "@/components/patterns";
import { Badge, Button, Icon } from "@/components/ui";
import type { TeacherDirectoryItemDTO } from "../services/teacher-service";
import type { ClassSummaryDTO } from "../types/academic-types";
import { ClassFormDialog } from "./class-form-dialog";

export interface ClassManagementSectionProps {
  serviceUnitId: string;
  academicYearId: string | null;
  classes: ClassSummaryDTO[];
  teachers: TeacherDirectoryItemDTO[];
  canCreate: boolean;
  canUpdate: boolean;
  canArchive: boolean;
}

const CATEGORY_OPTIONS = [
  { value: "ALL", label: "Semua jenjang" },
  { value: "TK", label: "TK" },
  { value: "SD", label: "SD" },
  { value: "SMP", label: "SMP" },
] as const;

const CAPACITY_OPTIONS = [
  { value: "ALL", label: "Semua ketersediaan" },
  { value: "AVAILABLE", label: "Kursi tersedia" },
  { value: "FULL", label: "Kapasitas penuh" },
] as const;

export function ClassManagementSection({
  serviceUnitId,
  academicYearId,
  classes,
  teachers,
  canCreate,
  canUpdate,
  canArchive,
}: ClassManagementSectionProps) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("ALL");
  const [capacityFilter, setCapacityFilter] = React.useState("ALL");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingClass, setEditingClass] =
    React.useState<ClassSummaryDTO | null>(null);

  const activeTeachers = React.useMemo(
    () => teachers.filter((t) => t.active),
    [teachers]
  );

  const filteredClasses = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...classes]
      .filter((cls) => {
        if (categoryFilter !== "ALL" && cls.category !== categoryFilter) {
          return false;
        }
        if (capacityFilter === "AVAILABLE" && cls.isFull) return false;
        if (capacityFilter === "FULL" && !cls.isFull) return false;
        if (!q) return true;
        return (
          cls.name.toLowerCase().includes(q) ||
          (cls.roomName ?? "").toLowerCase().includes(q) ||
          (cls.mainTeacherName ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.active !== b.active) return a.active ? -1 : 1;
        return a.name.localeCompare(b.name, "id");
      });
  }, [classes, search, categoryFilter, capacityFilter]);

  const filterCount =
    (categoryFilter !== "ALL" ? 1 : 0) + (capacityFilter !== "ALL" ? 1 : 0);

  const openCreate = () => {
    setEditingClass(null);
    setDialogOpen(true);
  };

  const openEdit = (cls: ClassSummaryDTO) => {
    if (!canUpdate) return;
    setEditingClass(cls);
    setDialogOpen(true);
  };

  return (
    <section aria-label="Daftar kelas" className="space-y-4">
      <SearchToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Cari kelas, ruang, atau pengajar..."
        filterCount={filterCount}
        onResetAll={() => {
          setSearch("");
          setCategoryFilter("ALL");
          setCapacityFilter("ALL");
        }}
        resultSummary={
          <span>
            Menampilkan{" "}
            <strong className="font-semibold text-foreground tabular-nums">
              {filteredClasses.length}
            </strong>{" "}
            dari{" "}
            <strong className="font-semibold text-foreground tabular-nums">
              {classes.length}
            </strong>{" "}
            kelas{canUpdate ? " · Klik kartu untuk mengubah." : ""}
          </span>
        }
        desktopFilters={
          <>
            <GenericFilterSelect
              label="Filter jenjang kelas"
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={CATEGORY_OPTIONS}
            />
            <GenericFilterSelect
              label="Filter ketersediaan kursi"
              value={capacityFilter}
              onChange={setCapacityFilter}
              options={CAPACITY_OPTIONS}
            />
          </>
        }
        mobileFilterContent={
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="class-mobile-category"
                className="block text-xs font-medium text-foreground"
              >
                Jenjang
              </label>
              <GenericFilterSelect
                id="class-mobile-category"
                label="Filter jenjang kelas"
                value={categoryFilter}
                onChange={setCategoryFilter}
                options={CATEGORY_OPTIONS}
                className="w-full"
              />
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="class-mobile-capacity"
                className="block text-xs font-medium text-foreground"
              >
                Ketersediaan kursi
              </label>
              <GenericFilterSelect
                id="class-mobile-capacity"
                label="Filter ketersediaan kursi"
                value={capacityFilter}
                onChange={setCapacityFilter}
                options={CAPACITY_OPTIONS}
                className="w-full"
              />
            </div>
          </div>
        }
        actions={
          canCreate && academicYearId ? (
            <Button
              type="button"
              variant="primary"
              size="sm"
              leftIcon={<Icon icon={Plus} size="xs" />}
              onClick={openCreate}
            >
              Tambah kelas
            </Button>
          ) : undefined
        }
      />

      {filteredClasses.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredClasses.map((cls) => {
            const cardInner = (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-foreground">
                      {cls.name}
                    </h3>
                    <p className="text-xs text-secondary-foreground">
                      Jenjang {cls.category} ·{" "}
                      {cls.roomName ?? "Griya Asih Lawang"}
                    </p>
                  </div>
                  <Badge variant={cls.isFull ? "warning" : "success"} size="sm">
                    {cls.isFull
                      ? "Kapasitas penuh"
                      : `Sisa ${cls.remainingSeats} kursi`}
                  </Badge>
                </div>

                <dl className="grid grid-cols-2 gap-3 pt-2 border-t border-border-subtle text-xs">
                  <div>
                    <dt className="text-muted-foreground">Pengajar utama</dt>
                    <dd className="font-medium text-foreground mt-0.5">
                      {cls.mainTeacherName ?? "Belum ditentukan"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">
                      Peserta didik aktif
                    </dt>
                    <dd className="font-mono font-semibold text-foreground mt-0.5 tabular-nums">
                      {cls.enrolledCount} / {cls.capacity}
                    </dd>
                  </div>
                </dl>
              </>
            );

            if (canUpdate) {
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => openEdit(cls)}
                  aria-label={`Ubah kelas ${cls.name}`}
                  className="text-left rounded-card border border-border bg-surface p-5 space-y-3 hover:border-primary/40 hover:bg-surface-subtle/40 transition-colors focus-ring cursor-pointer"
                >
                  {cardInner}
                </button>
              );
            }

            return (
              <section
                key={cls.id}
                className="rounded-card border border-border bg-surface p-5 space-y-3"
              >
                {cardInner}
              </section>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Building2}
          title={
            classes.length > 0
              ? "Tidak ada kelas yang sesuai."
              : "Belum ada kelas terdaftar."
          }
          description={
            classes.length > 0
              ? "Coba ubah kata kunci pencarian atau atur ulang filter jenjang dan ketersediaan."
              : "Tambahkan kelas bimbingan belajar untuk mulai menempatkan peserta didik."
          }
        />
      )}

      {(canCreate || canUpdate) && academicYearId && (
        <ClassFormDialog
          key={`${editingClass?.id ?? "new"}-${dialogOpen ? "open" : "closed"}`}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          serviceUnitId={serviceUnitId}
          academicYearId={academicYearId}
          editingClass={editingClass}
          activeTeachers={activeTeachers}
          canArchive={canArchive}
          onSuccess={() => router.refresh()}
        />
      )}
    </section>
  );
}
