/**
 * Finance Domain Public API (11 §16, F24-01).
 * Cross-domain consumers MUST ONLY import from this barrel file.
 */
export const DOMAIN_NAME = "finance" as const;

export {
  closeFinancePeriod,
  computeAccountBalances,
  computePeriodSnapshot,
  createFinanceAccount,
  createFinanceCategory,
  createFinancePeriod,
  createFinanceShareLink,
  createPublicationDraftFromFinancePeriod,
  getFinanceWorkspaceSummary,
  hashShareToken,
  listApprovedPublicTransparencyPeriods,
  listFinanceAccountsForWorkspace,
  listFinanceCategoriesForWorkspace,
  listFinancePeriodsForWorkspace,
  listFinanceShareLinksForWorkspace,
  listFinanceTransactionsForWorkspace,
  recordFinanceTransaction,
  resolveSharedFinanceReportByToken,
  revokeFinanceShareLink,
  submitFinancePeriodToGovernance,
  verifyFinanceTransaction,
  voidFinanceTransaction,
} from "./services/finance-service";

export {
  closeFinancePeriodAction,
  createFinanceAccountAction,
  createFinanceCategoryAction,
  createFinancePeriodAction,
  createFinanceShareLinkAction,
  createPublicationDraftFromFinancePeriodAction,
  recordFinanceTransactionAction,
  revokeFinanceShareLinkAction,
  submitFinancePeriodToGovernanceAction,
  verifyFinanceTransactionAction,
  voidFinanceTransactionAction,
} from "./actions/finance-actions";

export {
  authorizeCloseFinancePeriod,
  authorizeCreateFinanceTransaction,
  authorizeManageFinanceAccount,
  authorizeManageFinanceShareLink,
  authorizeReadFinance,
  authorizeVerifyFinanceTransactionWithSoD,
  authorizeVoidFinanceTransaction,
  canReadFinance,
} from "./permissions/finance-policy";

export {
  createFinanceAccountSchema,
  createFinanceCategorySchema,
  createFinancePeriodSchema,
  createFinanceShareLinkSchema,
  createFinanceTransactionSchema,
  FINANCE_ACCOUNT_TYPE_VALUES,
  FINANCE_PERIOD_STATUS_VALUES,
  FINANCE_TRANSACTION_STATUS_VALUES,
  FINANCE_TRANSACTION_TYPE_VALUES,
  voidFinanceTransactionSchema,
  type CreateFinanceAccountInput,
  type CreateFinanceCategoryInput,
  type CreateFinancePeriodInput,
  type CreateFinanceShareLinkInput,
  type CreateFinanceTransactionInput,
  type VoidFinanceTransactionInput,
} from "./validators/finance-validator";

export {
  FINANCE_ACCOUNT_TYPE_LABELS,
  FINANCE_TRANSACTION_TYPE_LABELS,
  type FinanceAccountDTO,
  type FinanceAccountTypeCode,
  type FinanceCategoryDTO,
  type FinancePeriodDTO,
  type FinancePeriodStatusCode,
  type FinanceShareLinkDTO,
  type FinanceTransactionDTO,
  type FinanceTransactionStatusCode,
  type FinanceTransactionTypeCode,
  type FinanceWorkspaceSummaryDTO,
  type PublicTransparencyPeriodDTO,
  type SharedFinanceReportDTO,
} from "./types/finance-types";

export { FinanceWorkspaceClient } from "./components/finance-workspace-client";

