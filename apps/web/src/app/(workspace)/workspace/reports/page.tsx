import type { Metadata } from "next";
import { listAcademicYears } from "@/features/academic";
import {
  getGovernanceOperationalMetrics,
  getGovernanceWorkspaceSummary,
  GovernanceWorkspaceClient,
  listGovernanceReportsForWorkspace,
} from "@/features/governance";
import { requireSession } from "@/server/auth/session";
import { can } from "@/server/permissions";

export const instant = false;

export const metadata: Metadata = {
  title: "Laporan | PMKI",
  description:
    "Tata kelola laporan pelayanan berjenjang Rumah Belajar PMKI dengan prinsip pemisahan tugas dan riwayat keputusan permanen.",
};

interface ReportsPageProps {
  searchParams: Promise<{
    search?: string;
    status?: string;
    type?: string;
    sort?: string;
    page?: string;
  }>;
}

export default async function WorkspaceReportsPage({
  searchParams,
}: ReportsPageProps) {
  const [session, resolvedParams] = await Promise.all([
    requireSession(),
    searchParams,
  ]);

  const primaryUnitId = session.memberships[0]?.serviceUnitId;
  const search = resolvedParams.search ?? "";
  const status = resolvedParams.status ?? "ALL";
  const reportType = resolvedParams.type ?? "ALL";
  const sort = resolvedParams.sort ?? "UPDATED_DESC";
  const rawPage = Number.parseInt(resolvedParams.page ?? "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const canCreate = can(session, "report.create", {
    serviceUnitId: primaryUnitId,
  });
  const canReview = can(session, "report.review", {
    serviceUnitId: primaryUnitId,
  });
  const canApprove = can(session, "report.approve", {
    serviceUnitId: primaryUnitId,
  });
  const canCreatePublication = can(session, "publication.create", {
    serviceUnitId: primaryUnitId,
  });

  const [reportsRes, summary, metrics, academicYears] = await Promise.all([
    listGovernanceReportsForWorkspace(session, {
      search,
      status,
      reportType,
      sort,
    }),
    getGovernanceWorkspaceSummary(session),
    canCreate
      ? getGovernanceOperationalMetrics(session)
      : Promise.resolve({
          activeStudentsCount: 0,
          recordedAttendanceSessionsCount: 0,
          developmentNotesCount: 0,
        }),
    canCreate && primaryUnitId
      ? listAcademicYears(primaryUnitId)
      : Promise.resolve([]),
  ]);

  if (!reportsRes.success) {
    return (
      <div
        role="alert"
        className="rounded-card border border-danger/30 bg-danger-soft p-6 text-sm text-danger"
      >
        <p className="font-semibold">Akses ditolak</p>
        <p className="mt-1">{reportsRes.error.message}</p>
      </div>
    );
  }

  return (
    <GovernanceWorkspaceClient
      reports={reportsRes.data}
      summary={summary}
      metrics={metrics}
      academicYears={academicYears}
      initialSearch={search}
      initialStatus={status}
      initialType={reportType}
      initialSort={sort}
      initialPage={page}
      currentUserId={session.id}
      canCreate={canCreate}
      canReview={canReview}
      canApprove={canApprove}
      canCreatePublication={canCreatePublication}
    />
  );
}
