"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import {
  Building2,
  CalendarCheck,
  FileCheck2,
  History,
  LayoutDashboard,
  Newspaper,
  Settings,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { ConnectivityTopBanner } from "@/hooks/use-connectivity";
import type { UserPersona } from "@/lib/auth/personas";
import { PageContainer, type ContainerWidth } from "./page-container";
import { Sidebar, type SidebarNavGroup } from "./sidebar";
import { WorkspaceBottomNav } from "./workspace-bottom-nav";
import { WorkspaceHeader, type WorkspaceHeaderUser } from "./workspace-header";

/**
 * Default Canonical Workspace Navigation (10-CONTENT-MICROCOPY-GUIDE.md §5 & §5A).
 * Navigation labels use Title Case; zero non-canonical terms.
 */
export const DEFAULT_WORKSPACE_NAV: SidebarNavGroup[] = [
  {
    id: "ringkasan",
    title: "Ringkasan",
    personas: ["GURU", "PENGURUS", "SUPERADMIN"],
    items: [
      {
        id: "dashboard",
        label: "Dashboard",
        href: "/workspace",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    id: "rumah-belajar",
    title: "Rumah Belajar",
    personas: ["GURU", "PENGURUS", "SUPERADMIN"],
    items: [
      {
        id: "students",
        label: "Peserta Didik",
        href: "/workspace/students",
        icon: Users,
        requiredPermission: "student.read",
      },
      {
        id: "attendance",
        label: "Kehadiran",
        href: "/workspace/attendance",
        icon: CalendarCheck,
        requiredPermission: "attendance.read",
      },
      {
        id: "development",
        label: "Perkembangan Peserta",
        href: "/workspace/development",
        icon: TrendingUp,
        requiredPermission: "development.read",
      },
      {
        id: "academic",
        label: "Kelas & Pengajar",
        shortLabel: "Kelas",
        href: "/workspace/academic",
        icon: Building2,
        requiredPermissions: ["class.read", "teacher.read"],
      },
    ],
  },
  {
    id: "tata-kelola",
    title: "Tata Kelola",
    personas: ["PENGURUS", "SUPERADMIN"],
    items: [
      {
        id: "consent",
        label: "Persetujuan",
        href: "/workspace/consent",
        icon: ShieldCheck,
        requiredPermission: "consent.read",
      },
      {
        id: "publishing",
        label: "Publikasi",
        href: "/workspace/publishing",
        icon: Newspaper,
        requiredPermissions: ["publication.read", "media.read"],
      },
      {
        id: "reports",
        label: "Laporan",
        href: "/workspace/reports",
        icon: FileCheck2,
        requiredPermission: "report.read",
      },
      {
        id: "finance",
        label: "Keuangan",
        href: "/workspace/finance",
        icon: Wallet,
        requiredPermission: "finance.read",
      },
    ],
  },
  {
    id: "sistem",
    title: "Sistem",
    personas: ["PENGURUS", "SUPERADMIN"],
    items: [
      {
        id: "audit",
        label: "Jejak Audit",
        href: "/workspace/audit",
        icon: History,
        requiredPermission: "audit.read",
      },
      {
        id: "administration",
        label: "Administrasi",
        href: "/workspace/administration",
        icon: Settings,
        requiredPermissions: ["user.read", "role.manage", "permission.manage"],
      },
    ],
  },
];

export interface AppShellProps {
  navGroups?: SidebarNavGroup[];
  user?: WorkspaceHeaderUser;
  userPermissions?: string[];
  userPersona?: UserPersona;
  academicYearLabel?: string;
  contentWidth?: ContainerWidth;
  headerRightSlot?: React.ReactNode;
  mobileFooterActionSlot?: React.ReactNode;
  collapsedFooterActionSlot?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({
  navGroups = DEFAULT_WORKSPACE_NAV,
  user,
  userPermissions,
  userPersona,
  academicYearLabel,
  contentWidth = "default",
  headerRightSlot,
  mobileFooterActionSlot,
  collapsedFooterActionSlot,
  children,
}: AppShellProps) {
  const pathname = usePathname() || "/workspace";
  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(false);

  const toggleSidebar = React.useCallback(() => {
    setIsSidebarCollapsed((prev) => !prev);
  }, []);

  const activeItem = navGroups
    .flatMap((g) => g.items)
    .find(
      (item) =>
        pathname === item.href ||
        (item.href !== "/workspace" && pathname.startsWith(`${item.href}/`))
    );

  const currentViewLabel =
    pathname === "/workspace/profile" ||
    pathname.startsWith("/workspace/profile/")
      ? "Profil Saya"
      : (activeItem?.label ?? "Dashboard");

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col overflow-x-clip">
      <div className="flex-1 flex min-h-screen">
        <Sidebar
          groups={navGroups}
          currentPath={pathname}
          userPermissions={userPermissions}
          userPersona={userPersona}
          isCollapsed={isSidebarCollapsed}
          onToggle={toggleSidebar}
          footerActionSlot={mobileFooterActionSlot ?? headerRightSlot}
          collapsedFooterActionSlot={collapsedFooterActionSlot}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <WorkspaceHeader
            currentViewLabel={currentViewLabel}
            academicYearLabel={academicYearLabel}
            user={user}
          />

          <ConnectivityTopBanner />

          <WorkspaceBottomNav
            groups={navGroups}
            userPermissions={userPermissions}
            userPersona={userPersona}
            currentPath={pathname}
            footerActionSlot={mobileFooterActionSlot ?? headerRightSlot}
          />

          <main className="flex-1 py-6 sm:py-8">
            <PageContainer width={contentWidth}>{children}</PageContainer>
          </main>
        </div>
      </div>
    </div>
  );
}

