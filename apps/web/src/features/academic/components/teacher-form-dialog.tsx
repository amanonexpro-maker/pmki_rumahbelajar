"use client";

import * as React from "react";
import {
  Button,
  Checkbox,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui";
import {
  createAcademicTeacherAction,
  updateAcademicTeacherAction,
} from "../actions/teacher-actions";
import type { TeacherDirectoryItemDTO } from "../services/teacher-service";

export interface TeacherLinkableUserOption {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  affiliation: string | null;
}

export interface TeacherFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serviceUnitId: string;
  teacher: TeacherDirectoryItemDTO | null;
  availableUsers?: TeacherLinkableUserOption[];
  onSuccess: () => void;
}

export function TeacherFormDialog({
  open,
  onOpenChange,
  serviceUnitId,
  teacher,
  availableUsers = [],
  onSuccess,
}: TeacherFormDialogProps) {
  const isEdit = Boolean(teacher);

  const [linkedUserId, setLinkedUserId] = React.useState<string>(
    teacher?.userId ?? "NONE"
  );
  const [name, setName] = React.useState(teacher?.name ?? "");
  const [originSchool, setOriginSchool] = React.useState(
    teacher?.originSchool ?? ""
  );
  const [phone, setPhone] = React.useState(teacher?.phone ?? "");
  const [email, setEmail] = React.useState(teacher?.email ?? "");
  const [isCoordinator, setIsCoordinator] = React.useState(
    teacher?.isCoordinator ?? false
  );
  const [active, setActive] = React.useState(teacher?.active ?? true);
  const [deactivationReason, setDeactivationReason] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const isDeactivating = Boolean(isEdit && teacher?.active && !active);

  const handleLinkedUserChange = (nextVal: string) => {
    setLinkedUserId(nextVal);
    if (nextVal === "NONE") return;
    const matched = availableUsers.find((u) => u.id === nextVal);
    if (!matched) return;
    setName(matched.name);
    setEmail(matched.email);
    if (matched.phone) setPhone(matched.phone);
    if (matched.affiliation) setOriginSchool(matched.affiliation);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    const resolvedUserId = linkedUserId === "NONE" ? null : linkedUserId;

    if (isDeactivating && deactivationReason.trim().length < 5) {
      setErrorMsg(
        "Alasan penonaktifan pengajar wajib diisi minimal 5 karakter."
      );
      setSubmitting(false);
      return;
    }

    try {
      const res = isEdit && teacher
        ? await updateAcademicTeacherAction({
            teacherId: teacher.id,
            serviceUnitId,
            userId: resolvedUserId,
            name,
            phone: phone.trim() || null,
            email: email.trim() || null,
            originSchool: originSchool.trim() || null,
            isCoordinator,
            active,
            reason: isDeactivating ? deactivationReason.trim() : null,
          })
        : await createAcademicTeacherAction({
            serviceUnitId,
            userId: resolvedUserId,
            name,
            phone: phone.trim() || null,
            email: email.trim() || null,
            originSchool: originSchool.trim() || null,
            isCoordinator,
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Ubah data pengajar" : "Tambah pengajar"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Perbarui informasi pengajar atau nonaktifkan apabila sudah tidak melayani."
              : "Tambahkan data pengajar baru untuk unit layanan ini."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-4">
            {availableUsers.length > 0 && (
              <div className="space-y-1">
                <label
                  htmlFor="teacher-form-linked-user"
                  className="block text-xs font-medium text-foreground"
                >
                  Tautkan ke akun pengguna (opsional)
                </label>
                <Select
                  value={linkedUserId}
                  onValueChange={handleLinkedUserChange}
                >
                  <SelectTrigger id="teacher-form-linked-user">
                    <SelectValue placeholder="Pilih akun pengguna" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">
                      Tidak ditautkan ke akun
                    </SelectItem>
                    {availableUsers.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name} ({u.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">
                  Memilih akun otomatis mengisi data profil dan menyinkronkan
                  pembaruan dari Profil Saya.
                </p>
              </div>
            )}

            <div className="space-y-1">
              <label
                htmlFor="teacher-form-name"
                className="block text-xs font-medium text-foreground"
              >
                Nama lengkap *
              </label>
              <Input
                id="teacher-form-name"
                required
                minLength={2}
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Budi Santoso S.Pd"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="teacher-form-origin"
                className="block text-xs font-medium text-foreground"
              >
                Asal sekolah / instansi (opsional)
              </label>
              <Input
                id="teacher-form-origin"
                maxLength={120}
                value={originSchool}
                onChange={(e) => setOriginSchool(e.target.value)}
                placeholder="Contoh: SD Katolik Lawang"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="teacher-form-phone"
                  className="block text-xs font-medium text-foreground"
                >
                  Nomor telepon (internal)
                </label>
                <Input
                  id="teacher-form-phone"
                  type="tel"
                  maxLength={30}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812-xxxx-xxxx"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="teacher-form-email"
                  className="block text-xs font-medium text-foreground"
                >
                  Email (internal)
                </label>
                <Input
                  id="teacher-form-email"
                  type="email"
                  maxLength={120}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@pmki.org"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer">
              <Checkbox
                checked={isCoordinator}
                onCheckedChange={(checked) => setIsCoordinator(checked === true)}
              />
              <span>Tandai sebagai koordinator pengajar</span>
            </label>

            {isEdit && (
              <div className="space-y-2.5">
                <label className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer">
                  <Checkbox
                    checked={active}
                    onCheckedChange={(checked) => setActive(checked === true)}
                  />
                  <span>Aktif melayani di unit ini</span>
                </label>

                {isDeactivating && (
                  <div className="rounded-control border border-danger/35 bg-danger-soft/40 p-3 space-y-1.5">
                    <label
                      htmlFor="teacher-deactivate-reason"
                      className="block text-xs font-medium text-danger"
                    >
                      Alasan penonaktifan pengajar *
                    </label>
                    <Input
                      id="teacher-deactivate-reason"
                      required
                      minLength={5}
                      maxLength={240}
                      value={deactivationReason}
                      onChange={(e) => setDeactivationReason(e.target.value)}
                      placeholder="Contoh: Pindah tugas ke luar kota"
                    />
                  </div>
                )}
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
            <Button
              type="button"
              variant="secondary"
              disabled={submitting}
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting
                ? "Menyimpan..."
                : isEdit
                  ? "Simpan perubahan"
                  : "Simpan pengajar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

