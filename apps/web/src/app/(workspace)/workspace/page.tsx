import { Suspense } from "react";
import type { Metadata } from "next";
import { getActiveAcademicYear } from "@/features/academic";
import {
  buildContextualDashboardViewModel,
  ContextualDashboardBody,
  DashboardOrientationHeader,
  getServiceUnitGeofence,
} from "@/features/organization";
import { requireSession, type SessionUser } from "@/server/auth/session";
import { DashboardBodySkeleton } from "./loading";

export const instant = false;

export const metadata: Metadata = {
  title: "Dashboard | Rumah Belajar Griya Asih Lawang — PMKI",
  description:
    "Ringkasan operasional kontekstual, presensi tim pelayanan, antrean tindak lanjut, jadwal belajar Sabtu, dan aktivitas terbaru.",
};

async function AsyncDashboardBody({ session }: { session: SessionUser }) {
  const vm = await buildContextualDashboardViewModel(session);
  return <ContextualDashboardBody vm={vm} />;
}

export default async function WorkspaceDashboardPage() {
  const session = await requireSession();
  const primaryUnitId = session.memberships[0]?.serviceUnitId;

  const [activeYear, unitInfo] = primaryUnitId
    ? await Promise.all([
        getActiveAcademicYear(primaryUnitId),
        getServiceUnitGeofence(primaryUnitId),
      ])
    : [null, null];

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Orientation Header synced with active Academic Year & Service Unit from DB */}
      <DashboardOrientationHeader
        session={session}
        academicYearName={activeYear?.name}
        serviceUnitName={unitInfo?.name}
      />

      {/* 2. Granular Streaming Boundary for Operational Aggregates */}
      <Suspense fallback={<DashboardBodySkeleton />}>
        <AsyncDashboardBody session={session} />
      </Suspense>
    </div>
  );
}
