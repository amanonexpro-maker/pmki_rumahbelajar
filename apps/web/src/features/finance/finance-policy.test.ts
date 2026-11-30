import { describe, expect, it } from "vitest";
import type { SessionUser } from "@/server/auth/session";
import {
  authorizeCloseFinancePeriod,
  authorizeReadFinance,
  authorizeVerifyFinanceTransactionWithSoD,
} from "./permissions/finance-policy";

const ORG_ID = "01945000-0000-7000-8000-000000000100";
const UNIT_ID = "01945000-0000-7000-8000-000000000200";
const OTHER_UNIT_ID = "01945000-0000-7000-8000-000000000201";

function makeUser(overrides: Partial<SessionUser> = {}): SessionUser {
  return {
    id: "user-1",
    email: "bendahara@pmki.local",
    name: "Bendahara",
    roles: ["UNIT_COORDINATOR"],
    permissions: [
      "finance.read",
      "finance.transaction.create",
      "finance.transaction.verify",
      "finance.period.close",
    ],
    memberships: [{ organizationId: ORG_ID, serviceUnitId: UNIT_ID }],
    ...overrides,
  };
}

describe("finance-policy", () => {
  it("denies unauthenticated user", () => {
    const res = authorizeReadFinance(null, UNIT_ID);
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.code).toBe("UNAUTHORIZED");
    }
  });

  it("denies out-of-scope unit access", () => {
    const user = makeUser();
    const res = authorizeCloseFinancePeriod(user, OTHER_UNIT_ID);
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.code).toBe("SCOPE_DENIED");
    }
  });

  it("enforces Separation of Duties on transaction verification even for PLATFORM_ADMIN", () => {
    const adminCreator = makeUser({
      id: "admin-1",
      roles: ["PLATFORM_ADMIN"],
      permissions: ["finance.transaction.verify"],
    });

    const selfVerify = authorizeVerifyFinanceTransactionWithSoD(
      adminCreator,
      UNIT_ID,
      "admin-1"
    );
    expect(selfVerify.success).toBe(false);
    if (!selfVerify.success) {
      expect(selfVerify.error.code).toBe("POLICY_DENIED");
    }

    const otherVerify = authorizeVerifyFinanceTransactionWithSoD(
      adminCreator,
      UNIT_ID,
      "user-2"
    );
    expect(otherVerify.success).toBe(true);
  });
});

