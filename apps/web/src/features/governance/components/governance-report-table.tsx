"use client";

import * as React from "react";
import { ChevronRight } from "lucide-react";
import { StatusBadge } from "@/components/compositions";
import { Icon } from "@/components/ui";
import type { ReportDTO } from "../types/governance-types";

export interface GovernanceReportTableProps {
  reports: ReportDTO[];
  onSelect: (report: ReportDTO) => void;
}

export const GovernanceReportTable = React.memo(function GovernanceReportTable({
  reports,
  onSelect,
}: GovernanceReportTableProps) {
  return (
    <div className="rounded-card border border-border bg-surface overflow-hidden">
      {/* Desktop: Clean Data Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border bg-surface-subtle/60 text-xs font-medium text-secondary-foreground">
              <th scope="col" className="py-2.5 pl-4 pr-3">
                Laporan
              </th>
              <th scope="col" className="py-2.5 px-3 whitespace-nowrap">
                Periode
              </th>
              <th scope="col" className="py-2.5 px-3 whitespace-nowrap">
                Penyusun
              </th>
              <th scope="col" className="py-2.5 px-3 whitespace-nowrap">
                Status
              </th>
              <th scope="col" className="py-2.5 pl-2 pr-4 w-10">
                <span className="sr-only">Detail</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle text-sm">
            {reports.map((report) => (
              <tr
                key={report.id}
                onClick={() => onSelect(report)}
                className="group cursor-pointer hover:bg-surface-subtle/60 transition-colors"
              >
                <td className="py-3 pl-4 pr-3 max-w-[360px]">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect(report);
                    }}
                    aria-label={`Buka detail laporan ${report.title}`}
                    className="block w-full text-left focus-ring rounded-xs cursor-pointer"
                  >
                    <p className="font-semibold text-foreground leading-snug truncate group-hover:text-primary transition-colors">
                      {report.title}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                      {report.reportTypeLabel}
                    </p>
                  </button>
                </td>
                <td className="py-3 px-3 text-xs text-foreground whitespace-nowrap">
                  {report.period}
                </td>
                <td className="py-3 px-3 text-xs text-secondary-foreground whitespace-nowrap">
                  {report.creatorName}
                </td>
                <td className="py-3 px-3 whitespace-nowrap">
                  <StatusBadge domain="report" status={report.status} />
                </td>
                <td className="py-3 pl-2 pr-4 text-right text-muted-foreground group-hover:text-foreground">
                  <Icon icon={ChevronRight} size="sm" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: Compact 2-Tier List */}
      <ul className="md:hidden divide-y divide-border-subtle">
        {reports.map((report) => (
          <li key={report.id}>
            <button
              type="button"
              onClick={() => onSelect(report)}
              aria-label={`Buka detail laporan ${report.title}`}
              className="w-full text-left px-4 py-3.5 space-y-2 hover:bg-surface-subtle/60 transition-colors cursor-pointer focus-ring"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-foreground leading-snug line-clamp-2">
                  {report.title}
                </p>
                <Icon
                  icon={ChevronRight}
                  size="sm"
                  className="text-muted-foreground shrink-0 mt-0.5"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground truncate">
                  {report.reportTypeLabel} · {report.period}
                </span>
                <div className="shrink-0">
                  <StatusBadge domain="report" status={report.status} />
                </div>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
});

