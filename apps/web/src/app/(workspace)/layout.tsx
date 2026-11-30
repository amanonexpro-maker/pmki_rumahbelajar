import * as React from "react";
import { AppShell } from "@/components/layout";
import { getActiveAcademicYear } from "@/features/academic";
import { ChangePasswordCard, LogoutButton } from "@/features/identity";
import { getRoleLabel, type SystemRole } from "@/lib/status";
import { requireSession } from "@/server/auth/session";

export const instant = false;

function formatPrimaryRoleLabel(roles: string[]): string {
  const firstRole = roles[0] as SystemRole | undefined;
  if (!firstRole) return "Pengguna";
  return getRoleLabel(firstRole) ?? firstRole;
}

/**
 * Protected Workspace Layout (05 §20, D-28).
 * Enforces server-side authentication via `requireSession()` (which calls
 * `supabase.auth.getUser()` + per-request DB RBAC resolution).
 */
export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();
  const primaryUnitId = session.memberships[0]?.serviceUnitId;
  const activeYear = primaryUnitId
    ? await getActiveAcademicYear(primaryUnitId).catch(() => null)
    : null;

  return (
    <AppShell
      user={{
        name: session.name,
        roleLabel: formatPrimaryRoleLabel(session.roles),
        avatarUrl: session.avatarUrl,
      }}
      userPermissions={session.permissions}
      userPersona={session.persona}
      academicYearLabel={activeYear ? `TA ${activeYear.name}` : undefined}
      headerRightSlot={<LogoutButton />}
      mobileFooterActionSlot={<LogoutButton showLabelOnMobile />}
      collapsedFooterActionSlot={<LogoutButton compact />}
    >
      {session.mustChangePassword ? (
        <div className="mx-auto max-w-xl py-4 space-y-4">
          <ChangePasswordCard forceMode />
        </div>
      ) : (
        children
      )}
    </AppShell>
  );
}

