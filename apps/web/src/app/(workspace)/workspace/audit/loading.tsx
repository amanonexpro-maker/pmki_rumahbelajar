import { Skeleton } from "@/components/ui";

export default function AuditLoading() {
  return (
    <div aria-busy="true" className="space-y-6">
      <div className="space-y-2 pb-2">
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-5 w-32 rounded-full" />
        </div>
        <Skeleton className="h-4 w-full max-w-md" />
      </div>

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <Skeleton className="h-10 flex-1 min-w-[220px] max-w-md rounded-control" />
          <Skeleton className="hidden md:block h-10 w-40 rounded-control" />
          <Skeleton className="hidden md:block h-10 w-36 rounded-control" />
        </div>
        <Skeleton className="h-3.5 w-44" />
      </div>

      <div className="rounded-card border border-border bg-surface p-6 space-y-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center justify-between gap-4 py-2 border-b border-border-subtle last:border-none"
          >
            <Skeleton className="h-3.5 w-28 shrink-0" />
            <div className="space-y-1.5 flex-1 max-w-md">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-4/5" />
            </div>
            <Skeleton className="hidden sm:block h-3.5 w-24 shrink-0" />
            <Skeleton className="hidden sm:block h-3.5 w-28 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}
