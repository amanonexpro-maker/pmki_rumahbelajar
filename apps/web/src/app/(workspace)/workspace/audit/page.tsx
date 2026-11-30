import type { Metadata } from "next";
import {
  AuditWorkspaceClient,
  listAuditLogsForWorkspace,
  parseAuditSortBy,
  parseAuditSortDir,
} from "@/features/audit";
import { requireSession } from "@/server/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Jejak Audit | PMKI",
  description:
    "Catatan permanen dan baca-saja atas setiap peristiwa penting di Platform Pelayanan Terpadu PMKI.",
};

interface AuditPageProps {
  searchParams: Promise<{
    search?: string;
    action?: string;
    entityType?: string;
    sortBy?: string;
    sortDir?: string;
    page?: string;
  }>;
}

export default async function WorkspaceAuditPage({
  searchParams,
}: AuditPageProps) {
  const [session, resolvedParams] = await Promise.all([
    requireSession(),
    searchParams,
  ]);

  const search = resolvedParams.search ?? "";
  const action = resolvedParams.action ?? "ALL";
  const entityType = resolvedParams.entityType ?? "ALL";
  const sortBy = parseAuditSortBy(resolvedParams.sortBy);
  const sortDir = parseAuditSortDir(resolvedParams.sortDir);
  const parsedPage = Number.parseInt(resolvedParams.page ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const listRes = await listAuditLogsForWorkspace(session, {
    search,
    action,
    entityType,
    sortBy,
    sortDir,
    page,
    pageSize: 20,
  });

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

  return (
    <AuditWorkspaceClient
      listResult={listRes.data}
      initialSearch={search}
      initialAction={action}
      initialEntityType={entityType}
      initialSortBy={sortBy}
      initialSortDir={sortDir}
    />
  );
}

