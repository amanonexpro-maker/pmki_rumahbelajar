"use client";

import * as React from "react";
import { CheckCircle2, Clock, MapPin, ShieldCheck } from "lucide-react";
import { Badge, Button, Icon, Input } from "@/components/ui";
import { formatTimeID, formatToIndonesianStandard } from "@/utils/date-formatter";
import { selfCheckInStaffAttendanceAction } from "../actions/staff-attendance-actions";
import type {
  StaffAttendanceItemDTO,
  StaffAttendanceStatus,
} from "../types/staff-attendance-types";

export interface StaffSelfCheckInCardProps {
  serviceUnitId: string;
  todayDate: string;
  checkinRadiusMeters: number;
  myTodayRecord: StaffAttendanceItemDTO | null;
  onSuccess?: () => void;
  compact?: boolean;
}

function getBrowserCoordinates(): Promise<{
  latitude: number;
  longitude: number;
}> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(
        new Error(
          "Perangkat atau browser Anda tidak mendukung layanan lokasi GPS."
        )
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (geoError) => {
        if (geoError.code === geoError.PERMISSION_DENIED) {
          reject(
            new Error(
              "Izin lokasi ditolak. Aktifkan izin lokasi di browser Anda untuk mencatat hadir, atau hubungi pengurus."
            )
          );
          return;
        }
        if (geoError.code === geoError.TIMEOUT) {
          reject(
            new Error(
              "Gagal memperoleh titik lokasi tepat waktu. Pastikan GPS aktif lalu coba lagi."
            )
          );
          return;
        }
        reject(
          new Error(
            "Lokasi perangkat tidak dapat dideteksi saat ini. Coba lagi atau hubungi pengurus."
          )
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 12_000,
        maximumAge: 10_000,
      }
    );
  });
}

export function StaffSelfCheckInCard({
  serviceUnitId,
  todayDate,
  checkinRadiusMeters,
  myTodayRecord,
  onSuccess,
  compact = false,
}: StaffSelfCheckInCardProps) {
  const [note, setNote] = React.useState(myTodayRecord?.note ?? "");
  const [pendingStatus, setPendingStatus] =
    React.useState<StaffAttendanceStatus | null>(null);
  const [feedback, setFeedback] = React.useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);

  const handleSubmit = async (status: StaffAttendanceStatus) => {
    setFeedback(null);
    setPendingStatus(status);

    try {
      let coords: { latitude: number; longitude: number } | null = null;
      if (status === "PRESENT") {
        coords = await getBrowserCoordinates();
      }

      const res = await selfCheckInStaffAttendanceAction({
        serviceUnitId,
        status,
        note: note.trim() || null,
        latitude: coords?.latitude ?? null,
        longitude: coords?.longitude ?? null,
      });

      if (!res.success) {
        setFeedback({ tone: "error", message: res.error.message });
        return;
      }

      setFeedback({
        tone: "success",
        message:
          status === "PRESENT"
            ? "Kehadiran Anda hari ini berhasil dicatat."
            : "Status izin Anda hari ini berhasil dicatat.",
      });
      onSuccess?.();
    } catch (error) {
      setFeedback({
        tone: "error",
        message:
          error instanceof Error
            ? error.message
            : "Gagal mencatat presensi. Coba lagi beberapa saat lagi.",
      });
    } finally {
      setPendingStatus(null);
    }
  };

  const isBusy = pendingStatus !== null;

  return (
    <section
      aria-label="Presensi tim pelayanan hari ini"
      className="rounded-card border border-border bg-surface p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-foreground">
            Presensi Anda hari ini
          </h2>
          <p className="text-xs text-secondary-foreground">
            {formatToIndonesianStandard(todayDate)} · Verifikasi lokasi dalam
            radius {checkinRadiusMeters} m untuk status hadir.
          </p>
        </div>

        {myTodayRecord && (
          <Badge
            variant={myTodayRecord.status === "PRESENT" ? "success" : "info"}
            size="sm"
            icon={
              <Icon
                icon={
                  myTodayRecord.status === "PRESENT" ? CheckCircle2 : Clock
                }
                size="xs"
                aria-hidden="true"
              />
            }
          >
            {myTodayRecord.status === "PRESENT" ? "Hadir" : "Izin"} ·{" "}
            {formatTimeID(myTodayRecord.checkedInAt)}
          </Badge>
        )}
      </div>

      {myTodayRecord && !compact && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-secondary-foreground">
          {myTodayRecord.verificationMethod === "GPS" && (
            <span className="inline-flex items-center gap-1">
              <Icon icon={MapPin} size="xs" aria-hidden="true" />
              Terverifikasi lokasi
              {typeof myTodayRecord.distanceMeters === "number"
                ? ` (${myTodayRecord.distanceMeters} m)`
                : ""}
            </span>
          )}
          {myTodayRecord.isManualIntervention && (
            <span className="inline-flex items-center gap-1">
              <Icon icon={ShieldCheck} size="xs" aria-hidden="true" />
              Dicatat pengurus ({myTodayRecord.recordedByName})
            </span>
          )}
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="flex-1 min-w-0">
          <label htmlFor="staff-checkin-note" className="sr-only">
            Catatan kegiatan (opsional)
          </label>
          <Input
            id="staff-checkin-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan (opsional, mis. Belajar reguler, Rapat pengurus)"
            maxLength={240}
            disabled={isBusy}
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="primary"
            size="md"
            disabled={isBusy}
            onClick={() => void handleSubmit("PRESENT")}
            leftIcon={<Icon icon={MapPin} size="xs" />}
            className="flex-1 sm:flex-initial"
          >
            {pendingStatus === "PRESENT" ? "Memeriksa lokasi..." : "Catat hadir"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="md"
            disabled={isBusy}
            onClick={() => void handleSubmit("PERMITTED")}
            className="flex-1 sm:flex-initial"
          >
            {pendingStatus === "PERMITTED" ? "Menyimpan..." : "Ajukan izin"}
          </Button>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.tone === "error" ? "alert" : "status"}
          className={
            feedback.tone === "error"
              ? "rounded-control border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger"
              : "rounded-control border border-success/30 bg-success-soft px-3.5 py-2.5 text-xs text-success-foreground"
          }
        >
          {feedback.message}
        </div>
      )}
    </section>
  );
}
