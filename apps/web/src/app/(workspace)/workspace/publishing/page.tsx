import type { Metadata } from "next";
import { listMediaEligibleForPublication } from "@/features/media";
import {
  canArchivePublication,
  getPublishingWorkspaceSummary,
  listPublicationsForWorkspace,
  PublishingWorkspaceClient,
} from "@/features/publishing";
import { requireSession } from "@/server/auth/session";
import { can } from "@/server/permissions";

export const instant = false;

export const metadata: Metadata = {
  title: "Publikasi | PMKI",
  description:
    "Kelola alur editorial dan tinjauan privasi konten publikasi Rumah Belajar PMKI.",
};

interface PublishingPageProps {
  searchParams: Promise<{
    search?: string;
    status?: string;
    page?: string;
  }>;
}

export default async function WorkspacePublishingPage({
  searchParams,
}: PublishingPageProps) {
  const [session, resolvedParams] = await Promise.all([
    requireSession(),
    searchParams,
  ]);

  const primaryUnitId = session.memberships[0]?.serviceUnitId;
  const search = resolvedParams.search ?? "";
  const status = resolvedParams.status ?? "ALL";
  const rawPage = Number.parseInt(resolvedParams.page ?? "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const [listRes, summary, eligibleMedia] = await Promise.all([
    listPublicationsForWorkspace(session, { search, status }),
    getPublishingWorkspaceSummary(session),
    listMediaEligibleForPublication(primaryUnitId),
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

  const canCreate =
    can(session, "publication.create", { serviceUnitId: primaryUnitId }) ||
    can(session, "publication.update", { serviceUnitId: primaryUnitId });
  const canReview = can(session, "publication.review", {
    serviceUnitId: primaryUnitId,
  });
  const canPublish = can(session, "publication.publish", {
    serviceUnitId: primaryUnitId,
  });
  const canArchive = canArchivePublication(session, primaryUnitId);

  return (
    <PublishingWorkspaceClient
      publications={listRes.data}
      summary={summary}
      eligibleMedia={eligibleMedia}
      initialSearch={search}
      initialStatus={status}
      initialPage={page}
      currentUserId={session.id}
      canCreate={canCreate}
      canReview={canReview}
      canPublish={canPublish}
      canArchive={canArchive}
    />
  );
}
