"use server";

import { revalidatePath } from "next/cache";
import { getCurrentSession } from "@/server/auth/session";
import type { ActionResult } from "@/server/contracts/result";
import {
  closeFinancePeriod,
  createFinanceAccount,
  createFinanceCategory,
  createFinancePeriod,
  createFinanceShareLink,
  createPublicationDraftFromFinancePeriod,
  recordFinanceTransaction,
  revokeFinanceShareLink,
  submitFinancePeriodToGovernance,
  verifyFinanceTransaction,
  voidFinanceTransaction,
} from "../services/finance-service";
import type {
  FinanceAccountDTO,
  FinanceCategoryDTO,
  FinancePeriodDTO,
  FinanceShareLinkDTO,
  FinanceTransactionDTO,
} from "../types/finance-types";
import type {
  CreateFinanceAccountInput,
  CreateFinanceCategoryInput,
  CreateFinancePeriodInput,
  CreateFinanceShareLinkInput,
  CreateFinanceTransactionInput,
  VoidFinanceTransactionInput,
} from "../validators/finance-validator";

function revalidateFinancePaths() {
  revalidatePath("/workspace/finance");
  revalidatePath("/workspace/reports");
  revalidatePath("/workspace/publishing");
  revalidatePath("/workspace");
  revalidatePath("/transparansi");
}

/**
 * Thin Server Actions for Finance Domain (09 §6–8).
 */
export async function createFinanceAccountAction(
  payload: CreateFinanceAccountInput
): Promise<ActionResult<FinanceAccountDTO>> {
  const session = await getCurrentSession();
  const result = await createFinanceAccount(session, payload);
  if (result.success) {
    revalidateFinancePaths();
  }
  return result;
}

export async function createFinanceCategoryAction(
  payload: CreateFinanceCategoryInput
): Promise<ActionResult<FinanceCategoryDTO>> {
  const session = await getCurrentSession();
  const result = await createFinanceCategory(session, payload);
  if (result.success) {
    revalidateFinancePaths();
  }
  return result;
}

export async function recordFinanceTransactionAction(
  payload: CreateFinanceTransactionInput
): Promise<ActionResult<FinanceTransactionDTO>> {
  const session = await getCurrentSession();
  const result = await recordFinanceTransaction(session, payload);
  if (result.success) {
    revalidateFinancePaths();
  }
  return result;
}

export async function verifyFinanceTransactionAction(
  transactionId: string
): Promise<ActionResult<{ id: string; status: "VERIFIED" }>> {
  const session = await getCurrentSession();
  const result = await verifyFinanceTransaction(session, transactionId);
  if (result.success) {
    revalidateFinancePaths();
  }
  return result;
}

export async function voidFinanceTransactionAction(
  payload: VoidFinanceTransactionInput
): Promise<ActionResult<{ id: string; status: "VOIDED" }>> {
  const session = await getCurrentSession();
  const result = await voidFinanceTransaction(session, payload);
  if (result.success) {
    revalidateFinancePaths();
  }
  return result;
}

export async function createFinancePeriodAction(
  payload: CreateFinancePeriodInput
): Promise<ActionResult<FinancePeriodDTO>> {
  const session = await getCurrentSession();
  const result = await createFinancePeriod(session, payload);
  if (result.success) {
    revalidateFinancePaths();
  }
  return result;
}

export async function closeFinancePeriodAction(
  periodId: string
): Promise<ActionResult<FinancePeriodDTO>> {
  const session = await getCurrentSession();
  const result = await closeFinancePeriod(session, periodId);
  if (result.success) {
    revalidateFinancePaths();
  }
  return result;
}

export async function submitFinancePeriodToGovernanceAction(
  periodId: string,
  classification: "PUBLIC" | "STAKEHOLDER" | "INTERNAL" = "PUBLIC"
): Promise<ActionResult<{ periodId: string; reportId: string }>> {
  const session = await getCurrentSession();
  const result = await submitFinancePeriodToGovernance(
    session,
    periodId,
    classification
  );
  if (result.success) {
    revalidateFinancePaths();
  }
  return result;
}

export async function createPublicationDraftFromFinancePeriodAction(
  periodId: string
): Promise<ActionResult<{ periodId: string; publicationId: string }>> {
  const session = await getCurrentSession();
  const result = await createPublicationDraftFromFinancePeriod(session, periodId);
  if (result.success) {
    revalidateFinancePaths();
  }
  return result;
}

export async function createFinanceShareLinkAction(
  payload: CreateFinanceShareLinkInput
): Promise<ActionResult<{ link: FinanceShareLinkDTO; rawToken: string }>> {
  const session = await getCurrentSession();
  const result = await createFinanceShareLink(session, payload);
  if (result.success) {
    revalidateFinancePaths();
  }
  return result;
}

export async function revokeFinanceShareLinkAction(
  shareLinkId: string
): Promise<ActionResult<{ id: string }>> {
  const session = await getCurrentSession();
  const result = await revokeFinanceShareLink(session, shareLinkId);
  if (result.success) {
    revalidateFinancePaths();
  }
  return result;
}

