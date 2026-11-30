"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { StaffSelfCheckInCard } from "@/features/attendance/client";
import { Badge, Icon } from "@/components/ui";
import { formatTimeID } from "@/utils/date-formatter";
import type { DashboardStaffCheckInDTO } from "../services/dashboard-overview-service";

export interface DashboardStaffCheckInStripProps {
  staffCheckIn: DashboardStaffCheckInDTO;
}

/**
 * Adaptive Tim Pelayanan check-in strip for Dashboard:
 * - Before check-in today: compact 1-step self check-in card (GPS Hadir / Izin).
 * - After check-in today: calm 1-line status bar to keep the Dashboard spacious.
 */
export function DashboardStaffCheckInStrip({
  staffCheckIn,
}: DashboardStaffCheckInStripProps) {
  const router = useRouter();

  if (!staffCheckIn.canSelfCheckIn) {
    return null;
  }

  const record = staffCheckIn.myTodayRecord;

  if (!record) {
    return (
      <StaffSelfCheckInCard
        serviceUnitId={staffCheckIn.serviceUnitId}
        todayDate={staffCheckIn.todayDate}
        checkinRadiusMeters={staffCheckIn.checkinRadiusMeters}
        myTodayRecord={null}
        onSuccess={() => router.refresh()}
        compact
      />
    );
  }

  const isPresent = record.status === "PRESENT";
  const sourceLabel = record.isManualIntervention
    ? `Dicatat ${record.recordedByName}`
    : record.verificationMethod === "GPS"
      ? "Terverifikasi lokasi"
      : "Mandiri";

  return (
    <section
      aria-label="Status presensi tim pelayanan hari ini"
      className="rounded-card border border-border bg-surface px-4 py-3 space-y-1.5 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-3"
    >
      <div className="flex items-center justify-between gap-2 sm:justify-start sm:min-w-0 sm:flex-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <Badge
            variant={isPresent ? "success" : "info"}
            size="sm"
            icon={
              <Icon
                icon={isPresent ? CheckCircle2 : Clock}
                size="xs"
                aria-hidden="true"
              />
            }
          >
            {isPresent ? "Hadir" : "Izin"} · {formatTimeID(record.checkedInAt)}
          </Badge>
          <p className="hidden sm:block text-xs text-secondary-foreground truncate">
            Presensi Anda hari ini tercatat ({sourceLabel})
            {record.note ? ` · ${record.note}` : ""}
          </p>
        </div>

        <Link
          href="/workspace/attendance?tab=staff"
          className="inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-primary hover:underline focus-ring rounded-xs px-1 shrink-0"
        >
          <span>Daftar tim</span>
          <Icon icon={ArrowRight} size="xs" aria-hidden="true" />
        </Link>
      </div>

      <p className="sm:hidden text-xs text-secondary-foreground">
        Presensi Anda hari ini tercatat ({sourceLabel})
        {record.note ? ` · ${record.note}` : ""}
      </p>
    </section>
  );
}
