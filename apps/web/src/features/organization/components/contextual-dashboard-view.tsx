import Link from "next/link";
import { PageHeader, SummaryStrip } from "@/components/patterns";
import { Badge, Icon } from "@/components/ui";
import { ICON_MAP } from "@/config/icons";
import { getRoleLabel, type SystemRole } from "@/lib/status";
import type { SessionUser } from "@/server/auth/session";
import { can } from "@/server/permissions/can";
import {
  getIndonesianTimeGreeting,
  type ContextualDashboardViewModelDTO,
  type DashboardActionLinkDTO,
  type DashboardActivityEntryDTO,
  type DashboardAttentionItemDTO,
  type DashboardTone,
  type DashboardUpcomingScheduleDTO,
} from "../services/dashboard-overview-service";
import { DashboardStaffCheckInStrip } from "./dashboard-staff-checkin-strip";

export interface ContextualDashboardViewProps {
  vm: ContextualDashboardViewModelDTO;
}

export interface DashboardOrientationHeaderProps {
  session?: SessionUser;
  academicYearName?: string;
  serviceUnitName?: string;
  vm?: ContextualDashboardViewModelDTO;
}

const DOT_TONE_CLASS: Record<DashboardTone, string> = {
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
  learning: "bg-learning",
  activity: "bg-activity",
  neutral: "bg-muted-foreground",
};

function resolvePermissionActions(session: SessionUser | undefined): {
  primaryAction: DashboardActionLinkDTO | null;
  secondaryAction: DashboardActionLinkDTO | null;
} {
  if (!session) return { primaryAction: null, secondaryAction: null };

  const serviceUnitId = session.memberships[0]?.serviceUnitId;
  const scope = serviceUnitId ? { serviceUnitId } : undefined;
  const hasPerm = (perm: string) => can(session, perm, scope);

  if (hasPerm("attendance.record")) {
    return {
      primaryAction: { label: "Catat presensi", href: "/workspace/attendance" },
      secondaryAction: hasPerm("student.verify")
        ? { label: "Verifikasi pendaftaran", href: "/workspace/students" }
        : hasPerm("development.create")
          ? {
              label: "Catatan perkembangan",
              href: "/workspace/development",
            }
          : null,
    };
  }

  if (hasPerm("report.approve") || hasPerm("report.review")) {
    return {
      primaryAction: { label: "Tinjau laporan", href: "/workspace/reports" },
      secondaryAction: hasPerm("media.review")
        ? {
            label: "Tinjau dokumentasi",
            href: "/workspace/publishing?tab=media",
          }
        : null,
    };
  }

  if (hasPerm("publication.create")) {
    return {
      primaryAction: {
        label: "Kelola publikasi",
        href: "/workspace/publishing",
      },
      secondaryAction: null,
    };
  }

  if (hasPerm("audit.read")) {
    return {
      primaryAction: { label: "Lihat jejak audit", href: "/workspace/audit" },
      secondaryAction: hasPerm("report.read")
        ? { label: "Lihat laporan", href: "/workspace/reports" }
        : null,
    };
  }

  return { primaryAction: null, secondaryAction: null };
}

function resolveHeaderData(props: DashboardOrientationHeaderProps): {
  eyebrow: string;
  title: string;
  badgeLabel: string;
  description: string;
  primaryAction: DashboardActionLinkDTO | null;
  secondaryAction: DashboardActionLinkDTO | null;
} {
  if (props.vm) {
    return {
      eyebrow: `${props.vm.serviceUnitName} · Tahun ajaran ${props.vm.academicYearName}`,
      title: `${props.vm.greeting}, ${props.vm.userName}`,
      badgeLabel: props.vm.primaryRoleLabel,
      description: props.vm.contextSummarySentence,
      primaryAction: props.vm.primaryAction,
      secondaryAction: props.vm.secondaryAction,
    };
  }

  const session = props.session;
  const primaryRole = (session?.roles[0] ?? "TEACHER") as SystemRole;
  const primaryRoleLabel = getRoleLabel(primaryRole) ?? primaryRole;
  const greeting = getIndonesianTimeGreeting();
  const userName = session?.name ?? "Pengguna";
  const unitName = props.serviceUnitName ?? "Rumah Belajar Griya Asih Lawang";
  const yearLabel = props.academicYearName
    ? ` · Tahun ajaran ${props.academicYearName}`
    : "";
  const { primaryAction, secondaryAction } = resolvePermissionActions(session);

  return {
    eyebrow: `${unitName}${yearLabel}`,
    title: `${greeting}, ${userName}`,
    badgeLabel: primaryRoleLabel,
    description:
      "Ringkasan operasional hari ini, tindak lanjut tugas, jadwal belajar, dan aktivitas terbaru.",
    primaryAction,
    secondaryAction,
  };
}

export function DashboardOrientationHeader(
  props: DashboardOrientationHeaderProps
) {
  const data = resolveHeaderData(props);

  return (
    <PageHeader
      eyebrow={data.eyebrow}
      title={data.title}
      badge={
        <Badge variant="primary" size="sm">
          {data.badgeLabel}
        </Badge>
      }
      description={data.description}
      primaryAction={
        data.primaryAction ? (
          <Link
            href={data.primaryAction.href}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-primary hover:bg-primary-hover text-primary-foreground px-4 py-2 text-sm font-semibold shadow-xs transition-colors active:scale-[0.985] focus-ring"
          >
            <span>{data.primaryAction.label}</span>
            <Icon icon={ICON_MAP.arrowRight} size="sm" aria-hidden="true" />
          </Link>
        ) : undefined
      }
      secondaryActions={
        data.secondaryAction ? (
          <Link
            href={data.secondaryAction.href}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-surface hover:bg-surface-subtle text-foreground border border-border px-4 py-2 text-sm font-semibold shadow-xs transition-colors active:scale-[0.985] focus-ring"
          >
            <span>{data.secondaryAction.label}</span>
          </Link>
        ) : undefined
      }
    />
  );
}

function DashboardAttentionSection({
  items,
}: {
  items: DashboardAttentionItemDTO[];
}) {
  return (
    <section
      aria-labelledby="dashboard-attention-heading"
      className="lg:col-span-6 space-y-3"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2
          id="dashboard-attention-heading"
          className="type-h3 text-foreground"
        >
          Perlu perhatian
        </h2>
        {items.length > 0 && (
          <span className="text-xs font-medium text-secondary-foreground tabular-nums">
            {items.length} kategori
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-card bg-surface border border-border px-5 py-6 flex items-start gap-3.5">
          <div className="w-8 h-8 rounded-pill bg-success-soft text-success flex items-center justify-center shrink-0 mt-0.5">
            <Icon icon={ICON_MAP.checkCircle} size="sm" aria-hidden="true" />
          </div>
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-foreground">
              Tidak ada tindak lanjut mendesak
            </p>
            <p className="type-caption text-secondary-foreground leading-relaxed">
              Seluruh antrean verifikasi, presensi, dan tinjauan dalam cakupan
              tugas Anda telah mutakhir.
            </p>
          </div>
        </div>
      ) : (
        <ul
          role="list"
          className="rounded-card bg-surface border border-border divide-y divide-border-subtle overflow-hidden"
        >
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                className="group w-full min-h-14 text-left px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-surface-subtle/60 transition-colors focus-ring"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${DOT_TONE_CLASS[item.tone]}`}
                  />
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                      {item.title}
                    </p>
                    <p className="type-caption text-secondary-foreground">
                      {item.detail}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary shrink-0">
                  <span className="hidden sm:inline">{item.actionLabel}</span>
                  <Icon
                    icon={ICON_MAP.arrowRight}
                    size="xs"
                    aria-hidden="true"
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DashboardScheduleSection({
  schedules,
  recentSessionsSummary,
}: {
  schedules: DashboardUpcomingScheduleDTO[];
  recentSessionsSummary: ContextualDashboardViewModelDTO["recentSessionsSummary"];
}) {
  return (
    <section
      aria-labelledby="dashboard-upcoming-heading"
      className="lg:col-span-6 space-y-3"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="dashboard-upcoming-heading"
          className="type-h3 text-foreground"
        >
          Jadwal belajar
        </h2>

        {recentSessionsSummary.canOpenAttendance && (
          <Link
            href="/workspace/attendance"
            className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-primary hover:underline focus-ring rounded-xs px-1"
          >
            <span>Buku presensi</span>
            <Icon icon={ICON_MAP.arrowRight} size="xs" aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="rounded-card bg-surface border border-border divide-y divide-border-subtle overflow-hidden">
        {schedules.slice(0, 5).map((item) => {
          const rowContent = (
            <div className="flex items-center justify-between gap-3 w-full">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-20 sm:w-24 shrink-0 pt-0.5">
                  <span className="text-xs font-semibold text-foreground tabular-nums block">
                    {item.timeRange}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Sabtu WIB
                  </span>
                </div>

                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                      {item.className}
                    </p>
                    {item.isCurrentUserTeacher && (
                      <Badge variant="primary" size="sm">
                        Kelas Anda
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-secondary-foreground">
                    {item.teacherName}
                  </p>
                </div>
              </div>

              {item.canManageAttendance && (
                <Icon
                  icon={ICON_MAP.arrowRight}
                  size="xs"
                  aria-hidden="true"
                  className="text-muted-foreground group-hover:text-primary transition-all group-hover:translate-x-0.5 shrink-0"
                />
              )}
            </div>
          );

          if (item.canManageAttendance) {
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-label={`Buka presensi ${item.className}`}
                className="group block px-4 sm:px-5 py-3.5 hover:bg-surface-subtle/60 transition-colors focus-ring"
              >
                {rowContent}
              </Link>
            );
          }

          return (
            <div key={item.id} className="px-4 sm:px-5 py-3.5">
              {rowContent}
            </div>
          );
        })}

        <div className="px-4 sm:px-5 py-3 bg-surface-subtle/50 flex flex-wrap items-center justify-between gap-2 type-caption text-secondary-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Icon
              icon={ICON_MAP.calendar}
              size="xs"
              aria-hidden="true"
              className="text-primary"
            />
            <span>
              Sesi terakhir ({recentSessionsSummary.latestDateLabel}):{" "}
              <strong className="text-foreground tabular-nums">
                {recentSessionsSummary.recordedClassesCount}/
                {recentSessionsSummary.totalClassesCount} kelas
              </strong>
            </span>
          </span>

          <Link
            href="/workspace/academic"
            className="inline-flex min-h-9 items-center text-xs font-semibold text-primary hover:underline focus-ring rounded-xs px-1"
          >
            Semua kelas
          </Link>
        </div>
      </div>
    </section>
  );
}

function DashboardActivitySection({
  items,
  canViewAuditLog,
}: {
  items: DashboardActivityEntryDTO[];
  canViewAuditLog: boolean;
}) {
  if (items.length === 0) return null;

  const activityGroups: {
    dateGroup: string;
    entries: DashboardActivityEntryDTO[];
  }[] = [];

  for (const item of items) {
    const existing = activityGroups.find((g) => g.dateGroup === item.dateGroup);
    if (existing) {
      existing.entries.push(item);
    } else {
      activityGroups.push({ dateGroup: item.dateGroup, entries: [item] });
    }
  }

  return (
    <section
      aria-labelledby="dashboard-activity-heading"
      className="pt-4 border-t border-border space-y-4"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2
          id="dashboard-activity-heading"
          className="type-h3 text-foreground"
        >
          Aktivitas terbaru
        </h2>

        {canViewAuditLog && (
          <Link
            href="/workspace/audit"
            className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-primary hover:underline focus-ring rounded-xs px-1"
          >
            <span>Lihat jejak audit</span>
            <Icon icon={ICON_MAP.arrowRight} size="xs" aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="space-y-4">
        {activityGroups.slice(0, 2).map((group) => (
          <div key={group.dateGroup} className="space-y-1.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {group.dateGroup}
            </h3>

            <ul role="list" className="divide-y divide-border-subtle">
              {group.entries.slice(0, 4).map((entry) => (
                <li
                  key={entry.id}
                  className="py-2.5 flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${DOT_TONE_CLASS[entry.tone]}`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {entry.title}
                      </p>
                      <p className="type-caption text-secondary-foreground">
                        {entry.context}
                      </p>
                    </div>
                  </div>

                  {entry.timeLabel && (
                    <span className="type-caption text-muted-foreground tabular-nums shrink-0">
                      {entry.timeLabel}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * Body sections of UI-3 Contextual Workspace Dashboard (`UI-UX §24`, `03 §5`, `10 §8`).
 */
export function ContextualDashboardBody({
  vm,
}: {
  vm: ContextualDashboardViewModelDTO;
}) {
  return (
    <>
      {vm.staffCheckIn && (
        <DashboardStaffCheckInStrip staffCheckIn={vm.staffCheckIn} />
      )}

      <SummaryStrip
        items={vm.summaryMetrics}
        ariaLabel="Ringkasan operasional"
        bordered
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <DashboardAttentionSection items={vm.attentionItems} />
        <DashboardScheduleSection
          schedules={vm.upcomingSchedules}
          recentSessionsSummary={vm.recentSessionsSummary}
        />
      </div>

      <DashboardActivitySection
        items={vm.activityItems}
        canViewAuditLog={vm.canViewAuditLog}
      />
    </>
  );
}

/**
 * UI-3 Contextual Workspace Dashboard (`UI-UX §24`, `03 §5`, `10 §8`, `AGENTS.md`).
 */
export function ContextualDashboardView({ vm }: ContextualDashboardViewProps) {
  return (
    <div className="flex flex-col gap-6">
      <DashboardOrientationHeader vm={vm} />
      <ContextualDashboardBody vm={vm} />
    </div>
  );
}
