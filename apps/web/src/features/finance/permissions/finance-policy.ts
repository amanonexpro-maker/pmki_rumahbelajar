import { PRIVACY_MESSAGES } from "@/lib/messages";
import type { SessionUser } from "@/server/auth/session";
import { fail, type ActionResult } from "@/server/contracts/result";
import { authorize, can } from "@/server/permissions";

/**
 * Finance Domain Authorization & Separation of Duties Policies (05 §8, §15, §21).
 *
 * CRITICAL RULE:
 * A user who recorded a transaction (`createdBy`) MUST NOT verify that same
 * transaction (`requireSeparationOfDuties: true`). Wins even over PLATFORM_ADMIN.
 */
export function canReadFinance(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
): boolean {
  return can(user, "finance.read", { serviceUnitId });
}

export function authorizeReadFinance(
  user: SessionUser | null | undefined,
  serviceUnitId?: string
) {
  return authorize(user, "finance.read", { serviceUnitId });
}

export function authorizeManageFinanceAccount(
  user: SessionUser | null | undefined,
  serviceUnitId: string
) {
  return authorize(user, "finance.account.manage", { serviceUnitId });
}

export function authorizeCreateFinanceTransaction(
  user: SessionUser | null | undefined,
  serviceUnitId: string
) {
  return authorize(user, "finance.transaction.create", { serviceUnitId });
}

export function authorizeVerifyFinanceTransactionWithSoD(
  user: SessionUser | null | undefined,
  serviceUnitId: string,
  transactionCreatorId: string | null
): ActionResult<true> {
  if (user?.id && transactionCreatorId && user.id === transactionCreatorId) {
    return fail("POLICY_DENIED", PRIVACY_MESSAGES.sodFinanceVerifyRestricted);
  }
  const decision = authorize(user, "finance.transaction.verify", {
    serviceUnitId,
    requireSeparationOfDuties: true,
    resourceOwnerId: transactionCreatorId,
  });
  if (!decision.success && decision.error.code === "POLICY_DENIED") {
    return fail("POLICY_DENIED", PRIVACY_MESSAGES.sodFinanceVerifyRestricted);
  }
  return decision;
}

export function authorizeVoidFinanceTransaction(
  user: SessionUser | null | undefined,
  serviceUnitId: string
) {
  return authorize(user, "finance.transaction.void", { serviceUnitId });
}

export function authorizeCloseFinancePeriod(
  user: SessionUser | null | undefined,
  serviceUnitId: string
) {
  return authorize(user, "finance.period.close", { serviceUnitId });
}

export function authorizeManageFinanceShareLink(
  user: SessionUser | null | undefined,
  serviceUnitId: string
) {
  return authorize(user, "finance.share.manage", { serviceUnitId });
}

