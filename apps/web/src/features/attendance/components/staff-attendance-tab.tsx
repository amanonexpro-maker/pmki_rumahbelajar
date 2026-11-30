"use client";

import * as React from "react";
import { UserCheck, UserPlus } from "lucide-react";
import { EmptyState } from "@/components/compositions";
import {
  DataTable,
  MobileCardList,
  type DataTableColumn,
} from "@/components/patterns";
import { Badge, Button, Icon } from "@/components/ui";
import { formatTimeID, formatToIndonesianStandard } from "@/utils/date-formatter";
import type {
  StaffAttendanceItemDTO,
  StaffAttendanceWorkspaceViewDTO,
} from "../types/staff-attendance-types";
import { StaffManualDialog } from "./staff-manual-dialog";
import { StaffSelfCheckInCard } from "./staff-self-checkin-card";

export interface StaffAttendanceTabProps {
  view: StaffAttendanceWorkspaceViewDTO;
  onRefresh: () => void;
}

const COLUMNS: DataTableColumn<StaffAttendanceItemDTO>[] = [
  {
    id: "name",
    header: "Nama",
    cell: (row) => (
      <span className="text-sm font-medium text-foreground">{row.userName}</span>
    ),
  },
  {
    id: "status",
    header: "Status",
    cell: (row) => (
      <Badge
        variant={row.status === "PRESENT" ? "success" : "info"}
        size="sm"
      >
        {row.status === "PRESENT" ? "Hadir" : "Izin"}
      </Badge>
    ),
  },
  {
    id: "time",
    header: "Waktu",
    cell: (row) => (
      <span className="text-xs text-secondary-foreground tabular-nums whitespace-nowrap">
        {formatTimeID(row.checkedInAt)}
      </span>
    ),
  },
  {
    id: "note",
    header: "Catatan",
    cell: (row) => (
      <span className="text-xs text-secondary-foreground">
        {row.note ?? "—"}
      </span>
    ),
  },
  {
    id: "source",
    header: "Keterangan",
    cell: (row) => (
      <span className="text-xs text-muted-foreground whitespace-nowrap">
        {row.isManualIntervention
          ? `Dicatat ${row.recordedByName}`
          : row.verificationMethod === "GPS"
            ? "Terverifikasi lokasi"
            : "Mandiri"}
      </span>
    ),
  },
];

export function StaffAttendanceTab({
  view,
  onRefresh,
}: StaffAttendanceTabProps) {
  const [manualOpen, setManualOpen] = React.useState(false);

  return (
    <div className="space-y-6">
      {view.canSelfCheckIn && (
        <StaffSelfCheckInCard
          serviceUnitId={view.serviceUnitId}
          todayDate={view.todayDate}
          checkinRadiusMeters={view.checkinRadiusMeters}
          myTodayRecord={view.myTodayRecord}
          onSuccess={onRefresh}
        />
      )}

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-sm font-semibold text-foreground">
              Daftar kehadiran · {formatToIndonesianStandard(view.selectedDate)}
            </h2>
            <p className="text-xs text-secondary-foreground tabular-nums">
              Hadir {view.summary.presentCount} · Izin{" "}
              {view.summary.permittedCount} dari {view.summary.totalMembers}{" "}
              anggota tim
            </p>
          </div>

          {view.canManageManual && view.unitMembers.length > 0 && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={<Icon icon={UserPlus} size="xs" />}
              onClick={() => setManualOpen(true)}
            >
              Catat manual
            </Button>
          )}
        </div>

        <DataTable
          columns={COLUMNS}
          data={view.records}
          getRowKey={(row) => row.id}
          caption="Daftar presensi tim pelayanan"
          renderMobileRow={(row) => (
            <MobileCardList
              title={
                <span className="text-sm font-semibold text-foreground">
                  {row.userName}
                </span>
              }
              badge={
                <Badge
                  variant={row.status === "PRESENT" ? "success" : "info"}
                  size="sm"
                >
                  {row.status === "PRESENT" ? "Hadir" : "Izin"}
                </Badge>
              }
              primaryMeta={
                <p className="text-xs text-secondary-foreground tabular-nums">
                  {formatTimeID(row.checkedInAt)} ·{" "}
                  {row.isManualIntervention
                    ? `Dicatat ${row.recordedByName}`
                    : row.verificationMethod === "GPS"
                      ? "Terverifikasi lokasi"
                      : "Mandiri"}
                </p>
              }
              secondaryMeta={
                row.note ? (
                  <p className="text-xs text-foreground leading-relaxed">
                    {row.note}
                  </p>
                ) : undefined
              }
            />
          )}
          emptyState={
            <EmptyState
              icon={UserCheck}
              title="Belum ada presensi tim pada tanggal ini."
              description="Pengajar, relawan, dan pengurus dapat mencatat kehadiran langsung melalui kartu di atas, atau pengurus dapat menggunakan tombol Catat manual."
            />
          }
        />
      </div>

      {view.canManageManual && (
        <StaffManualDialog
          key={`${view.selectedDate}-${manualOpen ? "open" : "closed"}`}
          open={manualOpen}
          onOpenChange={setManualOpen}
          serviceUnitId={view.serviceUnitId}
          defaultDate={view.selectedDate}
          members={view.unitMembers}
          onSuccess={onRefresh}
        />
      )}
    </div>
  );
}
