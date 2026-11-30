import { SummaryStripSkeleton } from "@/components/patterns";
import { Skeleton } from "@/components/ui";

export default function WorkspaceAcademicLoading() {
  return (
    <div aria-busy="true" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-full max-w-md" />
        </div>
        <Skeleton className="h-9 w-40 rounded-control" />
      </div>

      <SummaryStripSkeleton />

      <div className="flex items-center gap-2 border-b border-border pb-2">
        <Skeleton className="h-8 w-24 rounded-control" />
        <Skeleton className="h-8 w-28 rounded-control" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Skeleton className="h-36 rounded-card" />
        <Skeleton className="h-36 rounded-card" />
      </div>
    </div>
  );
}
