import * as React from "react";
import Link from "next/link";
import { Icon, Skeleton } from "@/components/ui";
import { ICON_MAP } from "@/config/icons";
import { cn } from "@/lib/cn";

export interface SummaryStripItem {
  id: string;
  label: string;
  value: React.ReactNode;
  context?: React.ReactNode;
  href?: string;
  onClick?: () => void;
  badge?: React.ReactNode;
}

export interface SummaryStripProps {
  items: SummaryStripItem[];
  ariaLabel?: string;
  bordered?: boolean;
  className?: string;
}

export const summaryStripGridClass =
  "grid grid-cols-2 gap-3 sm:gap-y-6 sm:gap-x-6 lg:grid-cols-4 sm:divide-x sm:divide-border";

/**
 * SummaryStrip (Fase 19 Step 2 - P3, W2, UI-UX §30).
 * Primitif strip ringkasan operasional dengan grid 2x2 pada mobile (< 640px)
 * dan grid berkolom dengan pembatas garis pada tablet/desktop (>= 640px).
 * Server-safe (komponen server murni).
 */
export function SummaryStrip({
  items,
  ariaLabel = "Ringkasan operasional",
  bordered = true,
  className,
}: SummaryStripProps) {
  if (!items || items.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={ariaLabel}
      className={cn(
        bordered && "border-y border-border py-4 sm:py-5",
        className
      )}
    >
      <div className={summaryStripGridClass}>
        {items.map((item, idx) => {
          const inner = (
            <div
              className={cn(
                "h-full p-3.5 rounded-card border border-border-subtle bg-surface sm:border-0 sm:bg-transparent sm:p-0",
                idx > 0 && "sm:pl-6"
              )}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xl sm:text-2xl font-bold text-foreground tabular-nums tracking-tight">
                  {item.value}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {item.badge}
                  {(item.href || item.onClick) && (
                    <Icon
                      icon={ICON_MAP.arrowUpRight}
                      size="sm"
                      aria-hidden="true"
                      className="opacity-70 text-primary group-hover:opacity-100 transition-opacity"
                    />
                  )}
                </div>
              </div>
              <p className="mt-1 text-xs sm:text-sm font-semibold text-foreground leading-snug">
                {item.label}
              </p>
              {item.context && (
                <p className="mt-0.5 text-[11px] sm:text-xs text-secondary-foreground line-clamp-1 sm:line-clamp-none">
                  {item.context}
                </p>
              )}
            </div>
          );

          if (item.href) {
            return (
              <Link
                key={item.id}
                href={item.href}
                className="min-w-0 group block text-left rounded-card sm:rounded-control transition-colors hover:bg-surface-subtle/70 focus-ring"
              >
                {inner}
              </Link>
            );
          }

          if (item.onClick) {
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className="min-w-0 w-full group block text-left rounded-card sm:rounded-control transition-colors hover:bg-surface-subtle/70 focus-ring cursor-pointer"
              >
                {inner}
              </button>
            );
          }

          return (
            <div key={item.id} className="min-w-0">
              {inner}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export interface SummaryStripSkeletonProps {
  count?: number;
  ariaLabel?: string;
  bordered?: boolean;
  className?: string;
}

/**
 * SummaryStripSkeleton (Fase 19 Step 2 - P4, R-MAJ-2).
 * Skeleton loader dekoratif untuk strip ringkasan operasional.
 * Menggunakan summaryStripGridClass yang sama persis agar kelas strip satu sumber kebenaran.
 * Server-safe (komponen server murni).
 */
export function SummaryStripSkeleton({
  count = 4,
  bordered = true,
  className,
}: SummaryStripSkeletonProps) {
  return (
    <section
      aria-hidden="true"
      className={cn(
        bordered && "border-y border-border py-4 sm:py-5",
        className
      )}
    >
      <div className={summaryStripGridClass}>
        {Array.from({ length: count }).map((_, idx) => (
          <Skeleton
            key={idx}
            className="h-20 sm:h-16 rounded-card sm:rounded-none"
          />
        ))}
      </div>
    </section>
  );
}
