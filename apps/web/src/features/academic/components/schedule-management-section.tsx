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
} from "@/components/ui";
import {
  archiveAcademicScheduleAction,
  createAcademicScheduleAction,
  updateAcademicScheduleAction,
} from "../actions/schedule-actions";
import type { TeacherDirectoryItemDTO } from "../services/teacher-service";
import type {
  ClassSummaryDTO,
  ManagedScheduleDTO,
  SubjectDTO,
} from "../types/academic-types";
import { VALID_DAYS_OF_WEEK } from "../validators/academic-validator";

export interface ScheduleManagementSectionProps {
  serviceUnitId: string;
  schedules: ManagedScheduleDTO[];
  classes: ClassSummaryDTO[];
  subjects: SubjectDTO[];
  teachers: TeacherDirectoryItemDTO[];
  canCreate: boolean;
  canUpdate: boolean;
}

const SCHEDULE_DAY_OPTIONS = [
  { value: "ALL", label: "Semua hari" },
  ...VALID_DAYS_OF_WEEK.map((d) => ({ value: d, label: d })),
];

const SCHEDULE_STATUS_OPTIONS = [
  { value: "ALL", label: "Semua status" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
];

export function ScheduleManagementSection({
  serviceUnitId,
  schedules,
  classes,
  subjects,
  teachers,
  canCreate,
  canUpdate,
}: ScheduleManagementSectionProps) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [dayFilter, setDayFilter] = React.useState<string>("ALL");
  const [statusFilter, setStatusFilter] = React.useState<
    "ALL" | "ACTIVE" | "INACTIVE"
  >("ALL");

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ManagedScheduleDTO | null>(null);

  const activeClasses = React.useMemo(
    () => classes.filter((c) => c.active),
    [classes]
  );
  const activeSubjects = React.useMemo(
    () => subjects.filter((s) => s.active),
    [subjects]
  );
  const activeTeachers = React.useMemo(
    () => teachers.filter((t) => t.active),
    [teachers]
  );

  const [classId, setClassId] = React.useState("");
  const [subjectId, setSubjectId] = React.useState("");
  const [teacherId, setTeacherId] = React.useState("");
  const [dayOfWeek, setDayOfWeek] = React.useState<string>("Sabtu");
  const [startTime, setStartTime] = React.useState("15:00");
  const [endTime, setEndTime] = React.useState("15:45");
  const [location, setLocation] = React.useState("");
  const [active, setActive] = React.useState(true);
  const [deactivateReason, setDeactivateReason] = React.useState("");
  const [confirmArchive, setConfirmArchive] = React.useState(false);
  const [archiveReason, setArchiveReason] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setClassId(activeClasses[0]?.id ?? "");
    setSubjectId(activeSubjects[0]?.id ?? "");
    setTeacherId(activeTeachers[0]?.id ?? "");
    setDayOfWeek("Sabtu");
    setStartTime("15:00");
    setEndTime("15:45");
    setLocation("RAAL Griya Asih Lawang");
    setActive(true);
    setDeactivateReason("");
    setConfirmArchive(false);
    setArchiveReason("");
    setErrorMsg(null);
    setDialogOpen(true);
  };

  const openEdit = (item: ManagedScheduleDTO) => {
    setEditing(item);
    setClassId(item.classId);
    setSubjectId(item.subjectId);
    setTeacherId(item.teacherId);
    setDayOfWeek(item.dayOfWeek);
    setStartTime(item.startTime);
    setEndTime(item.endTime);
    setLocation(item.location ?? "");
    setActive(item.active);
    setDeactivateReason("");
    setConfirmArchive(false);
    setArchiveReason("");
    setErrorMsg(null);
    setDialogOpen(true);
  };

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return schedules.filter((item) => {
      if (dayFilter !== "ALL" && item.dayOfWeek !== dayFilter) return false;
      if (statusFilter === "ACTIVE" && !item.active) return false;
      if (statusFilter === "INACTIVE" && item.active) return false;
      if (!q) return true;
      return (
        item.className.toLowerCase().includes(q) ||
        item.subjectName.toLowerCase().includes(q) ||
        item.teacherName.toLowerCase().includes(q) ||
        (item.location ?? "").toLowerCase().includes(q)
      );
    });
  }, [schedules, search, dayFilter, statusFilter]);

  const isDeactivating = Boolean(editing && editing.active && !active);
  const missingPrerequisites =
    activeClasses.length === 0 ||
    activeSubjects.length === 0 ||
    activeTeachers.length === 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (isDeactivating && deactivateReason.trim().length < 5) {
      setErrorMsg("Alasan penonaktifan jadwal wajib diisi minimal 5 karakter.");
      return;
    }
    setSaving(true);
    try {
      const res = editing
        ? await updateAcademicScheduleAction({
            scheduleId: editing.id,
            serviceUnitId,
            classId,
            subjectId,
            teacherId,
            dayOfWeek,
            startTime,
            endTime,
            location: location.trim() || null,
            active,
            reason: isDeactivating ? deactivateReason.trim() : null,
          })
        : await createAcademicScheduleAction({
            serviceUnitId,
            classId,
            subjectId,
            teacherId,
            dayOfWeek,
            startTime,
            endTime,
            location: location.trim() || null,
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
      const res = await archiveAcademicScheduleAction({
        scheduleId: editing.id,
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
    <section aria-label="Daftar jadwal belajar mingguan" className="space-y-4">
      <SearchToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Cari kelas, mata pelajaran, atau pengajar..."
        filterCount={
          (dayFilter !== "ALL" ? 1 : 0) + (statusFilter !== "ALL" ? 1 : 0)
        }
        onResetAll={() => {
          setSearch("");
          setDayFilter("ALL");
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
              {schedules.length}
            </strong>{" "}
            jadwal{canUpdate ? " · Klik baris untuk mengubah." : ""}
          </span>
        }
        desktopFilters={
          <>
            <GenericFilterSelect
              id="schedule-desktop-day"
              label="Filter hari belajar"
              value={dayFilter}
              onChange={setDayFilter}
              options={SCHEDULE_DAY_OPTIONS}
            />
            <GenericFilterSelect
              id="schedule-desktop-status"
              label="Filter status jadwal"
              value={statusFilter}
              onChange={(v) =>
                setStatusFilter(v as "ALL" | "ACTIVE" | "INACTIVE")
              }
              options={SCHEDULE_STATUS_OPTIONS}
            />
          </>
        }
        mobileFilterContent={
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="schedule-mobile-day"
                className="block text-xs font-medium text-foreground"
              >
                Hari belajar
              </label>
              <GenericFilterSelect
                id="schedule-mobile-day"
                label="Filter hari belajar"
                value={dayFilter}
                onChange={setDayFilter}
                options={SCHEDULE_DAY_OPTIONS}
                className="w-full"
              />
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="schedule-mobile-status"
                className="block text-xs font-medium text-foreground"
              >
                Status
              </label>
              <GenericFilterSelect
                id="schedule-mobile-status"
                label="Filter status jadwal"
                value={statusFilter}
                onChange={(v) =>
                  setStatusFilter(v as "ALL" | "ACTIVE" | "INACTIVE")
                }
                options={SCHEDULE_STATUS_OPTIONS}
                className="w-full"
              />
            </div>
          </div>
        }
        actions={
          canCreate ? (
            <Button
              type="button"
              variant="primary"
              size="sm"
              leftIcon={<Icon icon={Plus} size="xs" />}
              disabled={missingPrerequisites}
              onClick={openCreate}
            >
              Tambah jadwal
            </Button>
          ) : undefined
        }
      />

      {filtered.length === 0 ? (
        <div className="rounded-card border border-border bg-surface p-8 text-center space-y-1.5">
          <p className="text-sm font-semibold text-foreground">
            Belum ada jadwal belajar tercatat.
          </p>
          <p className="text-xs text-muted-foreground">
            {missingPrerequisites
              ? "Pastikan sudah ada minimal satu kelas aktif, mata pelajaran aktif, dan pengajar aktif."
              : "Tambahkan jadwal agar orang tua dapat melihat waktu belajar terbaru di halaman publik."}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => (
            <div
              key={item.id}
              onClick={canUpdate ? () => openEdit(item) : undefined}
              role={canUpdate ? "button" : undefined}
              tabIndex={canUpdate ? 0 : undefined}
              onKeyDown={
                canUpdate
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openEdit(item);
                      }
                    }
                  : undefined
              }
              className={`rounded-card border border-border bg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                canUpdate ? "cursor-pointer hover:border-primary/40 focus-ring" : ""
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-primary">
                    {item.dayOfWeek}, {item.startTime}–{item.endTime} WIB
                  </span>
                  <Badge variant="neutral" size="sm">
                    {item.className}
                  </Badge>
                  <Badge variant={item.active ? "success" : "neutral"} size="sm">
                    {item.active ? "Aktif" : "Nonaktif"}
                  </Badge>
                </div>
                <p className="text-sm font-semibold text-foreground truncate">
                  {item.subjectName}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  Pengajar: {item.teacherName}
                  {item.location ? ` • ${item.location}` : ""}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Ubah jadwal belajar" : "Tambah jadwal belajar"}
            </DialogTitle>
            <DialogDescription>
              Jadwal aktif akan langsung tampil pada sesi belajar di halaman publik.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <DialogBody className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="sched-class" className="text-xs font-medium text-foreground">
                    Kelas *
                  </label>
                  <select
                    id="sched-class"
                    value={classId}
                    onChange={(e) => setClassId(e.target.value)}
                    className="h-10 w-full rounded-control border border-border bg-surface px-3 text-sm text-foreground focus-ring"
                    required
                  >
                    {activeClasses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.category})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="sched-subject" className="text-xs font-medium text-foreground">
                    Mata pelajaran *
                  </label>
                  <select
                    id="sched-subject"
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="h-10 w-full rounded-control border border-border bg-surface px-3 text-sm text-foreground focus-ring"
                    required
                  >
                    {activeSubjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="sched-teacher" className="text-xs font-medium text-foreground">
                  Pengajar *
                </label>
                <select
                  id="sched-teacher"
                  value={teacherId}
                  onChange={(e) => setTeacherId(e.target.value)}
                  className="h-10 w-full rounded-control border border-border bg-surface px-3 text-sm text-foreground focus-ring"
                  required
                >
                  {activeTeachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label htmlFor="sched-day" className="text-xs font-medium text-foreground">
                    Hari *
                  </label>
                  <select
                    id="sched-day"
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(e.target.value)}
                    className="h-10 w-full rounded-control border border-border bg-surface px-3 text-sm text-foreground focus-ring"
                    required
                  >
                    {VALID_DAYS_OF_WEEK.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="sched-start" className="text-xs font-medium text-foreground">
                    Jam mulai *
                  </label>
                  <Input
                    id="sched-start"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="sched-end" className="text-xs font-medium text-foreground">
                    Jam selesai *
                  </label>
                  <Input
                    id="sched-end"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="sched-loc" className="text-xs font-medium text-foreground">
                  Ruang / lokasi
                </label>
                <Input
                  id="sched-loc"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Contoh: Ruang Belajar A — RAAL Griya Asih"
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
                  <span>Jadwal aktif berlaku</span>
                </label>
              )}

              {isDeactivating && (
                <div className="space-y-1 rounded-control border border-warning-border bg-warning-soft/40 p-3">
                  <label htmlFor="sched-deact-reason" className="text-xs font-semibold text-foreground">
                    Alasan penonaktifan jadwal *
                  </label>
                  <Input
                    id="sched-deact-reason"
                    value={deactivateReason}
                    onChange={(e) => setDeactivateReason(e.target.value)}
                    placeholder="Contoh: Sesi dipindahkan ke pukul 15:45"
                    required
                  />
                </div>
              )}

              {editing && confirmArchive && (
                <div className="space-y-2.5 rounded-control border border-danger-border bg-danger-soft/40 p-3.5">
                  <p className="text-xs font-semibold text-danger">
                    Konfirmasi pengarsipan jadwal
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
                    : "Simpan jadwal"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
