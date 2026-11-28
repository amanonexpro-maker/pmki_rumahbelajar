import type { Metadata } from "next";
import Link from "next/link";
import {
  getMediaWorkspaceSummary,
  listMediaAssetsForWorkspace,
  listMediaEligibleForPublication,
  MediaWorkspaceClient,
  type MediaStudentOptionDTO,
} from "@/features/media";
import {
  canArchivePublication,
  getPublishingWorkspaceSummary,
  listPublicationsForWorkspace,
  PublishingWorkspaceClient,
} from "@/features/publishing";
import { listStudentsForWorkspace } from "@/features/students";
import { cn } from "@/lib/cn";
import { requireSession } from "@/server/auth/session";
import { can } from "@/server/permissions";

export const instant = false;

export const metadata: Metadata = {
  title: "Publikasi | PMKI",
  description:
    "Kelola alur editorial publikasi dan arsip dokumentasi Rumah Belajar PMKI.",
};

interface PublishingPageProps {
  searchParams: Promise<{
    tab?: string;
    search?: string;
    status?: string;
    category?: string;
    eligibility?: string;
    page?: string;
  }>;
}

function PublishingWorkspaceTabBar({
  activeTab,
  unreviewedMediaCount,
}: {
  activeTab: "publications" | "media";
  unreviewedMediaCount: number;
}) {
  return (
    <nav
      aria-label="Bagian workspace Publikasi dan Dokumentasi"
      className="flex items-center gap-1 border-b border-border"
    >
      <Link
        href="/workspace/publishing"
        aria-current={activeTab === "publications" ? "page" : undefined}
        className={cn(
          "px-3.5 py-2.5 text-xs sm:text-sm font-medium border-b-2 -mb-px transition-colors focus-ring rounded-t-xs",
          activeTab === "publications"
            ? "border-primary text-primary font-semibold"
            : "border-transparent text-muted-foreground hover:text-foreground"
        )}
      >
        Konten Publikasi
      </Link>
      <Link
        href="/workspace/publishing?tab=media"
        aria-current={activeTab === "media" ? "page" : undefined}
        className={cn(
          "inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-medium border-b-2 -mb-px transition-colors focus-ring rounded-t-xs",
          activeTab === "media"
            ? "border-primary text-primary font-semibold"
            : "border-transparent text-muted-foreground hover:text-foreground"
        )}
      >
        <span>Arsip Dokumentasi</span>
        {unreviewedMediaCount > 0 && (
          <span className="inline-flex items-center justify-center rounded-pill bg-warning-soft text-warning-foreground border border-warning-border px-1.5 py-0.2 text-[10px] font-semibold tabular-nums">
            {unreviewedMediaCount}
          </span>
        )}
      </Link>
    </nav>
  );
}

export default async function WorkspacePublishingPage({
  searchParams,
}: PublishingPageProps) {
  const [session, resolvedParams] = await Promise.all([
    requireSession(),
    searchParams,
  ]);

  const primaryUnitId = session.memberships[0]?.serviceUnitId;
  const canReadPub = can(session, "publication.read", {
    serviceUnitId: primaryUnitId,
  });
  const canReadMedia = can(session, "media.read", {
    serviceUnitId: primaryUnitId,
  });

  if (!canReadPub && !canReadMedia) {
    return (
      <div
        role="alert"
        className="rounded-card border border-danger/30 bg-danger-soft p-6 text-sm text-danger"
      >
        <p className="font-semibold">Akses ditolak</p>
        <p className="mt-1">Anda tidak memiliki akses untuk halaman ini.</p>
      </div>
    );
  }

  const activeTab: "publications" | "media" = !canReadPub
    ? "media"
    : !canReadMedia
      ? "publications"
      : resolvedParams.tab === "media"
        ? "media"
        : "publications";

  const search = resolvedParams.search ?? "";
  const rawPage = Number.parseInt(resolvedParams.page ?? "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const mediaSummary = canReadMedia
    ? await getMediaWorkspaceSummary(session)
    : { totalCount: 0, unreviewedCount: 0, eligibleCount: 0 };

  if (activeTab === "media") {
    const category = resolvedParams.category ?? "ALL";
    const eligibility = resolvedParams.eligibility ?? "ALL";

    const [mediaListRes, studentsRes] = await Promise.all([
      listMediaAssetsForWorkspace(session, { search, category, eligibility }),
      listStudentsForWorkspace(session, { page: 1, pageSize: 200 }),
    ]);

    if (!mediaListRes.success) {
      return (
        <div
          role="alert"
          className="rounded-card border border-danger/30 bg-danger-soft p-6 text-sm text-danger"
        >
          <p className="font-semibold">Akses ditolak</p>
          <p className="mt-1">{mediaListRes.error.message}</p>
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

    const canCreateMedia = can(session, "media.create", {
      serviceUnitId: primaryUnitId,
    });
    const canReviewMedia = can(session, "media.review", {
      serviceUnitId: primaryUnitId,
    });

    return (
      <div className="space-y-5">
        {canReadPub && canReadMedia && (
          <PublishingWorkspaceTabBar
            activeTab="media"
            unreviewedMediaCount={mediaSummary.unreviewedCount}
          />
        )}
        <MediaWorkspaceClient
          assets={mediaListRes.data}
          summary={mediaSummary}
          studentOptions={studentOptions}
          initialSearch={search}
          initialCategory={category}
          initialEligibility={eligibility}
          initialPage={page}
          currentUserId={session.id}
          canCreate={canCreateMedia}
          canReview={canReviewMedia}
          resetHref="/workspace/publishing?tab=media"
        />
      </div>
    );
  }

  const status = resolvedParams.status ?? "ALL";
  const [listRes, pubSummary, eligibleMedia] = await Promise.all([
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
    <div className="space-y-5">
      {canReadPub && canReadMedia && (
        <PublishingWorkspaceTabBar
          activeTab="publications"
          unreviewedMediaCount={mediaSummary.unreviewedCount}
        />
      )}
      <PublishingWorkspaceClient
        publications={listRes.data}
        summary={pubSummary}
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
    </div>
  );
}
