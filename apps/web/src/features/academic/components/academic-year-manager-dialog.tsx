"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Archive, Calendar, CheckCircle2, Pencil, Plus } from "lucide-react";
import {
  Badge,
  Button,
  Checkbox,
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
import { formatToIndonesianStandard } from "@/utils/date-formatter";
import {
  activateAcademicYearAction,
  archiveAcademicYearAction,
  createAcademicYearAction,
  updateAcademicYearAction,
} from "../actions/academic-year-actions";
import type { AcademicYearDTO } from "../types/academic-types";

export interface AcademicYearManagerTriggerProps {
  serviceUnitId: string;
  academicYears: AcademicYearDTO[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function AcademicYearForm({
  serviceUnitId,
  editing,
  onCancel,
  onSaved,
}: {
  serviceUnitId: string;
  editing: AcademicYearDTO | null;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = React.useState(editing?.name ?? "");
  const [startDate, setStartDate] = React.useState(editing?.startDate ?? "");
  const [endDate, setEndDate] = React.useState(editing?.endDate ?? "");
  const [setActive, setSetActive] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = editing
        ? await updateAcademicYearAction({
            academicYearId: editing.id,
            serviceUnitId,
            name,
            startDate,
            endDate,
          })
        : await createAcademicYearAction({
            serviceUnitId,
            name,
            startDate,
            endDate,
            setActive,
          });

      if (!res.success) {
        setErrorMsg(res.error.message);
        return;
      }

      onSaved();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-control border border-border bg-surface-subtle/50 p-4 space-y-3"
    >
      <p className="text-xs font-semibold text-foreground">
        {editing ? `Ubah Tahun Ajaran ${editing.name}` : "Tambah tahun ajaran baru"}
      </p>

      <div className="space-y-1">
        <label
          htmlFor="ay-name"
          className="block text-xs font-medium text-foreground"
        >
          Nama tahun ajaran *
        </label>
        <Input
          id="ay-name"
          required
          minLength={4}
          maxLength={40}
          placeholder="Contoh: 2027/2028"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label
            htmlFor="ay-start"
            className="block text-xs font-medium text-foreground"
          >
            Tanggal mulai *
          </label>
          <Input
            id="ay-start"
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="ay-end"
            className="block text-xs font-medium text-foreground"
          >
            Tanggal selesai *
          </label>
          <Input
            id="ay-end"
            type="date"
            required
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
      </div>

      {!editing && (
        <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
          <Checkbox
            checked={setActive}
            onCheckedChange={(checked) => setSetActive(checked === true)}
          />
          <span>Tetapkan langsung sebagai tahun ajaran aktif</span>
        </label>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-control border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger"
        >
          {errorMsg}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={submitting}
          onClick={onCancel}
        >
          Batal
        </Button>
        <Button type="submit" variant="primary" size="sm" disabled={submitting}>
          {submitting
            ? "Menyimpan..."
            : editing
              ? "Simpan perubahan"
              : "Simpan tahun ajaran"}
        </Button>
      </div>
    </form>
  );
}

export function AcademicYearManagerTrigger({
  serviceUnitId,
  academicYears,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: AcademicYearManagerTriggerProps) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = React.useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = controlledOnOpenChange ?? setInternalOpen;
  const [formMode, setFormMode] = React.useState<"closed" | "create" | "edit">(
    "closed"
  );
  const [editingYear, setEditingYear] = React.useState<AcademicYearDTO | null>(
    null
  );
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const handleActivate = async (year: AcademicYearDTO) => {
    setBusyId(year.id);
    setActionError(null);
    try {
      const res = await activateAcademicYearAction({
        academicYearId: year.id,
        serviceUnitId,
      });
      if (!res.success) {
        setActionError(res.error.message);
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleArchive = async (year: AcademicYearDTO) => {
    setBusyId(year.id);
    setActionError(null);
    try {
      const res = await archiveAcademicYearAction({
        academicYearId: year.id,
        serviceUnitId,
      });
      if (!res.success) {
        setActionError(res.error.message);
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        leftIcon={<Icon icon={Calendar} size="xs" />}
        onClick={() => {
          setActionError(null);
          setFormMode("closed");
          setEditingYear(null);
          setOpen(true);
        }}
      >
        Kelola tahun ajaran
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Kelola tahun ajaran</DialogTitle>
            <DialogDescription>
              Tambah, ubah, atau tetapkan tahun ajaran aktif untuk unit layanan
              ini.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-4">
            {formMode !== "closed" ? (
              <AcademicYearForm
                key={editingYear?.id ?? "new"}
                serviceUnitId={serviceUnitId}
                editing={formMode === "edit" ? editingYear : null}
                onCancel={() => {
                  setFormMode("closed");
                  setEditingYear(null);
                }}
                onSaved={() => {
                  setFormMode("closed");
                  setEditingYear(null);
                  router.refresh();
                }}
              />
            ) : (
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  leftIcon={<Icon icon={Plus} size="xs" />}
                  onClick={() => {
                    setEditingYear(null);
                    setFormMode("create");
                  }}
                >
                  Tambah tahun ajaran
                </Button>
              </div>
            )}

            {actionError && (
              <div
                role="alert"
                className="rounded-control border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger"
              >
                {actionError}
              </div>
            )}

            <ul
              role="list"
              className="divide-y divide-border-subtle rounded-card border border-border overflow-hidden"
            >
              {academicYears.map((year) => {
                const isBusy = busyId === year.id;
                return (
                  <li
                    key={year.id}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-surface"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          TA {year.name}
                        </span>
                        {year.active && (
                          <Badge variant="success" size="sm">
                            Aktif
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-secondary-foreground">
                        {formatToIndonesianStandard(year.startDate)} –{" "}
                        {formatToIndonesianStandard(year.endDate)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {!year.active && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={isBusy}
                          leftIcon={<Icon icon={CheckCircle2} size="xs" />}
                          onClick={() => void handleActivate(year)}
                        >
                          Aktifkan
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isBusy}
                        aria-label={`Ubah Tahun Ajaran ${year.name}`}
                        leftIcon={<Icon icon={Pencil} size="xs" />}
                        onClick={() => {
                          setEditingYear(year);
                          setFormMode("edit");
                        }}
                      >
                        Ubah
                      </Button>
                      {!year.active && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          aria-label={`Arsipkan Tahun Ajaran ${year.name}`}
                          className="text-danger hover:bg-danger-soft/60 hover:text-danger"
                          leftIcon={<Icon icon={Archive} size="xs" />}
                          onClick={() => void handleArchive(year)}
                        >
                          Arsipkan
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </DialogBody>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setOpen(false)}
            >
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

