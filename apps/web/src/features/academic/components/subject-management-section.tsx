"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { GenericFilterSelect } from "@/components/compositions";
import { SearchToolbar } from "@/components/patterns";
import {
  Badge,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Icon,
  Input,
  Textarea,
} from "@/components/ui";
import {
  archiveAcademicSubjectAction,
  createAcademicSubjectAction,
  updateAcademicSubjectAction,
} from "../actions/subject-actions";
import type { SubjectDTO } from "../types/academic-types";

export interface SubjectManagementSectionProps {
  serviceUnitId: string;
  subjects: SubjectDTO[];
  canManage: boolean;
}

const SUBJECT_STATUS_OPTIONS = [
  { value: "ALL", label: "Semua status" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
];

export function SubjectManagementSection({
  serviceUnitId,
  subjects,
  canManage,
}: SubjectManagementSectionProps) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<SubjectDTO | null>(null);

  const [code, setCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [active, setActive] = React.useState(true);
  const [deactivateReason, setDeactivateReason] = React.useState("");
  const [confirmArchive, setConfirmArchive] = React.useState(false);
  const [archiveReason, setArchiveReason] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setCode("");
    setName("");
    setDescription("");
    setActive(true);
    setDeactivateReason("");
    setConfirmArchive(false);
    setArchiveReason("");
    setErrorMsg(null);
    setDialogOpen(true);
  };

  const openEdit = (item: SubjectDTO) => {
    setEditing(item);
    setCode(item.code);
    setName(item.name);
    setDescription(item.description ?? "");
    setActive(item.active);
    setDeactivateReason("");
    setConfirmArchive(false);
    setArchiveReason("");
    setErrorMsg(null);
    setDialogOpen(true);
  };

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...subjects]
      .filter((s) => {
        if (statusFilter === "ACTIVE" && !s.active) return false;
        if (statusFilter === "INACTIVE" && s.active) return false;
        if (!q) return true;
        return (
          s.code.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          (s.description ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.active !== b.active) return a.active ? -1 : 1;
        return a.name.localeCompare(b.name, "id");
      });
  }, [subjects, search, statusFilter]);

  const isDeactivating = Boolean(editing && editing.active && !active);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (isDeactivating && deactivateReason.trim().length < 5) {
      setErrorMsg("Alasan penonaktifan mata pelajaran wajib diisi minimal 5 karakter.");
      return;
    }
    setSaving(true);
    try {
      const res = editing
        ? await updateAcademicSubjectAction({
            subjectId: editing.id,
            serviceUnitId,
            code,
            name,
            description: description.trim() || null,
            active,
            reason: isDeactivating ? deactivateReason.trim() : null,
          })
        : await createAcademicSubjectAction({
            serviceUnitId,
            code,
            name,
            description: description.trim() || null,
            active: true,
          });
      if (!res.success) {
        setErrorMsg(res.error.message);
        return;
      }
      setDialogOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async () => {
    if (!editing) return;
    setErrorMsg(null);
    if (archiveReason.trim().length < 5) {
      setErrorMsg("Alasan pengarsipan wajib diisi minimal 5 karakter.");
      return;
    }
    setSaving(true);
    try {
      const res = await archiveAcademicSubjectAction({
        subjectId: editing.id,
        serviceUnitId,
        reason: archiveReason.trim(),
      });
      if (!res.success) {
        setErrorMsg(res.error.message);
        return;
      }
      setDialogOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-label="Daftar kurikulum dan mata pelajaran" className="space-y-4">
      <SearchToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Cari kode atau nama mata pelajaran..."
        filterCount={statusFilter !== "ALL" ? 1 : 0}
        onResetAll={() => {
          setSearch("");
          setStatusFilter("ALL");
        }}
        resultSummary={
          <span>
            Menampilkan{" "}
            <strong className="font-semibold text-foreground tabular-nums">
              {filtered.length}
            </strong>{" "}
            dari{" "}
            <strong className="font-semibold text-foreground tabular-nums">
              {subjects.length}
            </strong>{" "}
            mata pelajaran{canManage ? " · Klik kartu untuk mengubah." : ""}
          </span>
        }
        desktopFilters={
          <GenericFilterSelect
            id="subject-desktop-status"
            label="Filter status mata pelajaran"
            value={statusFilter}
            onChange={(v) =>
              setStatusFilter(v as "ALL" | "ACTIVE" | "INACTIVE")
            }
            options={SUBJECT_STATUS_OPTIONS}
          />
        }
        mobileFilterContent={
          <div className="space-y-1.5">
            <label
              htmlFor="subject-mobile-status"
              className="block text-xs font-medium text-foreground"
            >
              Status
            </label>
            <GenericFilterSelect
              id="subject-mobile-status"
              label="Filter status mata pelajaran"
              value={statusFilter}
              onChange={(v) =>
                setStatusFilter(v as "ALL" | "ACTIVE" | "INACTIVE")
              }
              options={SUBJECT_STATUS_OPTIONS}
              className="w-full"
            />
          </div>
        }
        actions={
          canManage ? (
            <Button
              type="button"
              variant="primary"
              size="sm"
              leftIcon={<Icon icon={Plus} size="xs" />}
              onClick={openCreate}
            >
              Tambah mata pelajaran
            </Button>
          ) : undefined
        }
      />

      {filtered.length === 0 ? (
        <div className="rounded-card border border-border bg-surface p-8 text-center space-y-1.5">
          <p className="text-sm font-semibold text-foreground">
            Belum ada mata pelajaran yang cocok.
          </p>
          <p className="text-xs text-muted-foreground">
            {subjects.length === 0
              ? "Tambahkan mata pelajaran untuk mulai menyusun kurikulum dan jadwal kelas."
              : "Coba ubah kata kunci pencarian atau filter status."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((item) => (
            <div
              key={item.id}
              onClick={canManage ? () => openEdit(item) : undefined}
              role={canManage ? "button" : undefined}
              tabIndex={canManage ? 0 : undefined}
              onKeyDown={
                canManage
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openEdit(item);
                      }
                    }
                  : undefined
              }
              className={`rounded-card border border-border bg-surface p-4 space-y-2 transition-colors ${
                canManage ? "cursor-pointer hover:border-primary/40 focus-ring" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-mono text-[11px] font-semibold text-primary">
                    {item.code}
                  </span>
                  <h3 className="text-sm font-semibold text-foreground truncate">
                    {item.name}
                  </h3>
                </div>
                <Badge variant={item.active ? "success" : "neutral"} size="sm">
                  {item.active ? "Aktif" : "Nonaktif"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                {item.description ??
                  "Belum ada ringkasan fokus pembelajaran."}
              </p>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Ubah mata pelajaran" : "Tambah mata pelajaran"}
            </DialogTitle>
            <DialogDescription>
              Perubahan kurikulum aktif akan langsung tampil di halaman publik.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <DialogBody className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label htmlFor="subj-code" className="text-xs font-medium text-foreground">
                    Kode *
                  </label>
                  <Input
                    id="subj-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="MTK"
                    required
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label htmlFor="subj-name" className="text-xs font-medium text-foreground">
                    Nama mata pelajaran *
                  </label>
                  <Input
                    id="subj-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Matematika Ceria"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="subj-desc" className="text-xs font-medium text-foreground">
                  Deskripsi &amp; fokus pembelajaran
                </label>
                <Textarea
                  id="subj-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Jelaskan fokus materi yang akan tampil untuk orang tua di halaman Program."
                />
              </div>

              {editing && (
                <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className="h-4 w-4 rounded border-border accent-primary"
                  />
                  <span>Aktif diajarkan di unit ini</span>
                </label>
              )}

              {isDeactivating && (
                <div className="space-y-1 rounded-control border border-warning-border bg-warning-soft/40 p-3">
                  <label htmlFor="subj-deact-reason" className="text-xs font-semibold text-foreground">
                    Alasan penonaktifan *
                  </label>
                  <Input
                    id="subj-deact-reason"
                    value={deactivateReason}
                    onChange={(e) => setDeactivateReason(e.target.value)}
                    placeholder="Contoh: Materi digabung ke kelas literasi semester ini"
                    required
                  />
                </div>
              )}

              {editing && confirmArchive && (
                <div className="space-y-2.5 rounded-control border border-danger-border bg-danger-soft/40 p-3.5">
                  <p className="text-xs font-semibold text-danger">
                    Konfirmasi pengarsipan mata pelajaran
                  </p>
                  <Input
                    value={archiveReason}
                    onChange={(e) => setArchiveReason(e.target.value)}
                    placeholder="Tulis alasan pengarsipan (minimal 5 karakter)..."
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={saving}
                      onClick={() => {
                        setConfirmArchive(false);
                        setArchiveReason("");
                      }}
                    >
                      Batal
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      disabled={saving}
                      onClick={() => void handleArchive()}
                    >
                      {saving ? "Mengarsipkan..." : "Konfirmasi arsipkan"}
                    </Button>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-control border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger"
                >
                  {errorMsg}
                </div>
              )}
            </DialogBody>
            <DialogFooter>
              {editing && !confirmArchive && (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-danger hover:text-danger mr-auto"
                  onClick={() => setConfirmArchive(true)}
                >
                  Arsipkan
                </Button>
              )}
              <Button
                type="button"
                variant="secondary"
                disabled={saving}
                onClick={() => setDialogOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving
                  ? "Menyimpan..."
                  : editing
                    ? "Simpan perubahan"
                    : "Simpan mata pelajaran"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
