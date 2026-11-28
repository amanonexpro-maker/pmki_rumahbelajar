import type { Metadata } from "next";
import {
  getMediaWorkspaceSummary,
  listMediaAssetsForWorkspace,
  MediaWorkspaceClient,
  type MediaStudentOptionDTO,
} from "@/features/media";
import { listStudentsForWorkspace } from "@/features/students";
import { requireSession } from "@/server/auth/session";
import { can } from "@/server/permissions";

export const instant = false;

export const metadata: Metadata = {
  title: "Dokumentasi | PMKI",
  description:
    "Kelola dokumentasi kegiatan Rumah Belajar PMKI pada penyimpanan privat dengan tinjauan privasi berprinsip pemisahan tugas.",
};

interface MediaPageProps {
  searchParams: Promise<{
    search?: string;
    category?: string;
    eligibility?: string;
    page?: string;
  }>;
}

export default async function WorkspaceMediaPage({
  searchParams,
}: MediaPageProps) {
  const [session, resolvedParams] = await Promise.all([
    requireSession(),
    searchParams,
  ]);

  const primaryUnitId = session.memberships[0]?.serviceUnitId;
  const search = resolvedParams.search ?? "";
  const category = resolvedParams.category ?? "ALL";
  const eligibility = resolvedParams.eligibility ?? "ALL";
  const rawPage = Number.parseInt(resolvedParams.page ?? "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const [listRes, summary, studentsRes] = await Promise.all([
    listMediaAssetsForWorkspace(session, { search, category, eligibility }),
    getMediaWorkspaceSummary(session),
    listStudentsForWorkspace(session, { page: 1, pageSize: 200 }),
  ]);

  if (!listRes.success) {
    return (
      <div
        role="alert"
        className="rounded-card border border-danger/30 bg-danger-soft p-6 text-sm text-danger"
      >
        <p className="font-semibold">Akses ditolak</p>
        <p className="mt-1">{listRes.error.message}</p>
      </div>
    );
  }

  const studentOptions: MediaStudentOptionDTO[] = studentsRes.success
    ? studentsRes.data.items.map((s) => ({
        id: s.id,
        fullName: s.fullName,
        registrationNumber: s.registrationNumber,
      }))
    : [];

  const canCreate = can(session, "media.create", {
    serviceUnitId: primaryUnitId,
  });
  const canReview = can(session, "media.review", {
    serviceUnitId: primaryUnitId,
  });

  return (
    <MediaWorkspaceClient
      assets={listRes.data}
      summary={summary}
      studentOptions={studentOptions}
      initialSearch={search}
      initialCategory={category}
      initialEligibility={eligibility}
      initialPage={page}
      currentUserId={session.id}
      canCreate={canCreate}
      canReview={canReview}
    />
  );
}
