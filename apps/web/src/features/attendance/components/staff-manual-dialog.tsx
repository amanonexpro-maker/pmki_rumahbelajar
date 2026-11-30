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
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui";
import { recordManualStaffAttendanceAction } from "../actions/staff-attendance-actions";
import type {
  StaffAttendanceStatus,
  StaffDirectoryMemberDTO,
} from "../types/staff-attendance-types";

export interface StaffManualDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serviceUnitId: string;
  defaultDate: string;
  members: StaffDirectoryMemberDTO[];
  onSuccess: () => void;
}

export function StaffManualDialog({
  open,
  onOpenChange,
  serviceUnitId,
  defaultDate,
  members,
  onSuccess,
}: StaffManualDialogProps) {
  const [targetUserId, setTargetUserId] = React.useState(
    members[0]?.userId ?? ""
  );
  const [attendanceDate, setAttendanceDate] = React.useState(defaultDate);
  const [status, setStatus] = React.useState<StaffAttendanceStatus>("PRESENT");
  const [note, setNote] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setAttendanceDate(defaultDate);
      setStatus("PRESENT");
      setNote("");
      setErrorMsg(null);
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUserId) {
      setErrorMsg("Pilih anggota tim pelayanan terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await recordManualStaffAttendanceAction({
        serviceUnitId,
        targetUserId,
        attendanceDate,
        status,
        note: note.trim() || null,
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
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Catat presensi manual</DialogTitle>
          <DialogDescription>
            Digunakan pengurus apabila anggota lupa check-in atau mengalami
            kendala lokasi GPS.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="manual-staff-member"
                className="block text-xs font-medium text-foreground"
              >
                Anggota tim pelayanan
              </label>
              <Select value={targetUserId} onValueChange={setTargetUserId}>
                <SelectTrigger id="manual-staff-member">
                  <SelectValue placeholder="Pilih anggota" />
                </SelectTrigger>
                <SelectContent>
                  {members.map((member) => (
                    <SelectItem key={member.userId} value={member.userId}>
                      {member.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="manual-staff-date"
                className="block text-xs font-medium text-foreground"
              >
                Tanggal kehadiran
              </label>
              <Input
                id="manual-staff-date"
                type="date"
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-foreground">
                Status kehadiran
              </span>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={status === "PRESENT" ? "primary" : "secondary"}
                  size="md"
                  onClick={() => setStatus("PRESENT")}
                >
                  Hadir
                </Button>
                <Button
                  type="button"
                  variant={status === "PERMITTED" ? "primary" : "secondary"}
                  size="md"
                  onClick={() => setStatus("PERMITTED")}
                >
                  Izin
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="manual-staff-note"
                className="block text-xs font-medium text-foreground"
              >
                Catatan (opsional)
              </label>
              <Input
                id="manual-staff-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Mis. Lupa check-in, hadir belajar reguler"
                maxLength={240}
              />
            </div>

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
              {submitting ? "Menyimpan..." : "Simpan presensi"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
