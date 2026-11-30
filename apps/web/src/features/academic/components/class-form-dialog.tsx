"use client";

import * as React from "react";
import { Archive } from "lucide-react";
import {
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui";
import {
  archiveAcademicClassAction,
  createAcademicClassAction,
  updateAcademicClassAction,
} from "../actions/class-actions";
import type { TeacherDirectoryItemDTO } from "../services/teacher-service";
import type { ClassSummaryDTO } from "../types/academic-types";

export interface ClassFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serviceUnitId: string;
  academicYearId: string;
  editingClass: ClassSummaryDTO | null;
  activeTeachers: TeacherDirectoryItemDTO[];
  canArchive: boolean;
  onSuccess: () => void;
}

export function ClassFormDialog({
  open,
  onOpenChange,
  serviceUnitId,
  academicYearId,
  editingClass,
  activeTeachers,
  canArchive,
  onSuccess,
}: ClassFormDialogProps) {
  const isEdit = Boolean(editingClass);

  const initialTeacherId = React.useMemo(() => {
    if (!editingClass?.mainTeacherName) return "NONE";
    const matched = activeTeachers.find(
      (t) =>
        t.name.trim().toLowerCase() ===
        editingClass.mainTeacherName?.trim().toLowerCase()
    );
    return matched?.id ?? "NONE";
  }, [editingClass, activeTeachers]);

  const [name, setName] = React.useState(editingClass?.name ?? "");
  const [category, setCategory] = React.useState<string>(
    editingClass?.category ?? "SD"
  );
  const [capacity, setCapacity] = React.useState(
    String(editingClass?.capacity ?? 20)
  );
  const [roomName, setRoomName] = React.useState(editingClass?.roomName ?? "");
  const [mainTeacherId, setMainTeacherId] = React.useState(initialTeacherId);
  const [confirmArchive, setConfirmArchive] = React.useState(false);
  const [archiveReason, setArchiveReason] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [archiving, setArchiving] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    const resolvedTeacherId = mainTeacherId === "NONE" ? null : mainTeacherId;
    const parsedCapacity = Number.parseInt(capacity, 10);

    try {
      const res =
        isEdit && editingClass
          ? await updateAcademicClassAction({
              classId: editingClass.id,
              serviceUnitId,
              name,
              category,
              capacity: parsedCapacity,
              roomName: roomName.trim() || null,
              mainTeacherId: resolvedTeacherId,
            })
          : await createAcademicClassAction({
              serviceUnitId,
              academicYearId,
              name,
              category,
              capacity: parsedCapacity,
              roomName: roomName.trim() || null,
              mainTeacherId: resolvedTeacherId,
            });

      if (!res.success) {
        setErrorMsg(res.error.message);
        return;
      }

      onSuccess();
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchive = async () => {
    if (!editingClass || archiving) return;
    const trimmedReason = archiveReason.trim();
    if (trimmedReason.length < 5) {
      setErrorMsg("Alasan pengarsipan wajib diisi minimal 5 karakter.");
      return;
    }
    setArchiving(true);
    setErrorMsg(null);
    try {
      const res = await archiveAcademicClassAction({
        classId: editingClass.id,
        serviceUnitId,
        reason: trimmedReason,
      });
      if (!res.success) {
        setErrorMsg(res.error.message);
        return;
      }
      onSuccess();
      onOpenChange(false);
    } finally {
      setArchiving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Ubah kelas" : "Tambah kelas"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Perbarui nama kelas, kapasitas, ruang belajar, atau pengajar utama."
              : "Tambahkan kelas baru pada tahun ajaran aktif."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-4">
            <div className="space-y-1">
              <label
                htmlFor="class-form-name"
                className="block text-xs font-medium text-foreground"
              >
                Nama kelas *
              </label>
              <Input
                id="class-form-name"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: SD Kelas 4"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="class-form-category"
                  className="block text-xs font-medium text-foreground"
                >
                  Jenjang *
                </label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger id="class-form-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TK">TK</SelectItem>
                    <SelectItem value="SD">SD</SelectItem>
                    <SelectItem value="SMP">SMP</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="class-form-capacity"
                  className="block text-xs font-medium text-foreground"
                >
                  Kapasitas kursi *
                </label>
                <Input
                  id="class-form-capacity"
                  type="number"
                  required
                  min={1}
                  max={100}
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="class-form-room"
                className="block text-xs font-medium text-foreground"
              >
                Ruang belajar (opsional)
              </label>
              <Input
                id="class-form-room"
                maxLength={80}
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Contoh: Ruang Belajar A · Griya Asih"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="class-form-teacher"
                className="block text-xs font-medium text-foreground"
              >
                Pengajar utama (opsional)
              </label>
              <Select value={mainTeacherId} onValueChange={setMainTeacherId}>
                <SelectTrigger id="class-form-teacher">
                  <SelectValue placeholder="Pilih pengajar utama" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Belum ditentukan</SelectItem>
                  {activeTeachers.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {isEdit && canArchive && confirmArchive && (
              <div className="rounded-control border border-danger/35 bg-danger-soft/40 p-3.5 space-y-2.5">
                <label
                  htmlFor="class-archive-reason"
                  className="block text-xs font-medium text-danger"
                >
                  Alasan pengarsipan kelas *
                </label>
                <Input
                  id="class-archive-reason"
                  value={archiveReason}
                  onChange={(e) => setArchiveReason(e.target.value)}
                  placeholder="Contoh: Kelas digabung ke SD Kelas 3"
                  maxLength={240}
                  disabled={archiving}
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={archiving}
                    onClick={() => {
                      setConfirmArchive(false);
                      setArchiveReason("");
                      setErrorMsg(null);
                    }}
                  >
                    Batal
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={archiving}
                    onClick={() => void handleArchive()}
                  >
                    {archiving ? "Mengarsipkan..." : "Konfirmasi arsipkan"}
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
            {isEdit && canArchive && !confirmArchive && (
              <Button
                type="button"
                variant="ghost"
                disabled={submitting || archiving}
                leftIcon={<Icon icon={Archive} size="xs" />}
                className="text-danger hover:bg-danger-soft/60 hover:text-danger sm:mr-auto"
                onClick={() => {
                  setErrorMsg(null);
                  setConfirmArchive(true);
                }}
              >
                Arsipkan
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
              disabled={submitting || archiving}
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={submitting || archiving}
            >
              {submitting
                ? "Menyimpan..."
                : isEdit
                  ? "Simpan perubahan"
                  : "Simpan kelas"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

