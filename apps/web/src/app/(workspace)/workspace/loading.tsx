import { SummaryStripSkeleton } from "@/components/patterns";
import { Skeleton } from "@/components/ui";

export function DashboardBodySkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat data operasional ruang kerja"
      className="flex flex-col gap-6"
    >
      {/* Staff Check-in Strip Skeleton */}
      <Skeleton className="h-24 w-full rounded-card" />

      {/* Operational Summary Strip Skeleton */}
      <SummaryStripSkeleton />

      {/* Attention & Schedule Columns Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 space-y-3">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-44 w-full rounded-card" />
        </div>
        <div className="lg:col-span-6 space-y-3">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-44 w-full rounded-card" />
        </div>
      </div>
    </div>
  );
}

/**
 * Structured Workspace Skeleton Loading State (`08`: Loading = skeleton sesuai struktur, bukan global spinner).
 */
export default function WorkspaceLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat data ruang kerja"
      className="flex flex-col gap-6"
    >
      {/* Orientation Header Skeleton */}
      <div className="space-y-3">
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-4 w-full max-w-xl" />
      </div>

      <DashboardBodySkeleton />
    </div>
  );
}
