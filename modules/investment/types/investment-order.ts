import type { AccountType } from '@/modules/auth/types/register';
import type { RdpuRiskLevel, RdpuSourceSyncStatus } from './rdpu-catalog';

export type InvestmentOrderStatus =
  | 'PENDING_PAYMENT'
  | 'FUNDING_CONFIRMED'
  | 'READY_FOR_SUBMISSION'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'EXPIRED'
  | 'CANCELED'
  | 'REJECTED'
  | 'FAILED';

export type InvestmentOrderFundingStatus =
  | 'UNPAID'
  | 'PAYMENT_PENDING'
  | 'FUNDED'
  | 'PAYMENT_EXPIRED'
  | 'PAYMENT_FAILED'
  | 'REFUNDED';

export type PaymentChannelCategory =
  | 'VIRTUAL_ACCOUNT'
  | 'BANK_TRANSFER'
  | 'QRIS'
  | 'EWALLET';

export interface OrderPrerequisiteItem {
  key: 'kyc' | 'investor_account' | 'investment_consent';
  label: string;
  isFulfilled: boolean;
  statusLabel: string;
  description: string;
  actionHref: string;
  actionLabel: string;
}

export interface OrderableRdpuProduct {
  id: string;
  partnerId: string;
  partnerCode: string;
  partnerName: string;
  productCode: string;
  slug: string;
  name: string;
  summary: string | null;
  riskLevel: RdpuRiskLevel | null;
  riskDisclosure: string | null;
  investmentManager: string | null;
  custodianBank: string | null;
  managementFeeText: string | null;
  otherFeeText: string | null;
  prospectusSummary: string | null;
  sourceSyncStatus: RdpuSourceSyncStatus;
  sourceUpdatedAtLabel: string;
  minAmountIdr: number | null;
  maxAmountIdr: number;
  stepAmountIdr: number;
  hasActiveInvestorAccount: boolean;
  activeInvestorAccountId: string | null;
  maskedInvestorAccountLabel: string | null;
  isOrderable: boolean;
  unavailableReason: string | null;
}

export interface PaymentChannelOption {
  id: string;
  code: string;
  name: string;
  channelCategory: PaymentChannelCategory;
  providerName: string;
  minAmountIdr: number | null;
  maxAmountIdr: number | null;
  expiryMinutes: number;
  feeInfoText: string | null;
  isSimulated: boolean;
}

export interface SonarReflectionAnswers {
  q1Answer: boolean;
  q2Answer: boolean;
  q3Answer: boolean;
  reminderAcknowledged: boolean;
}

export interface InvestmentOrderSummary {
  id: string;
  referenceCode: string;
  productId: string;
  productCode: string;
  productName: string;
  partnerId: string;
  partnerName: string;
  maskedInvestorAccountLabel: string;
  orderAmountIdr: number;
  orderStatus: InvestmentOrderStatus;
  fundingStatus: InvestmentOrderFundingStatus;
  partnerProcessingStatus: string;
  allocationStatus: string;
  allocatedUnits: number | null;
  navPerUnit: number | null;
  allocatedAmountIdr: number | null;
  allocatedAtLabel: string | null;
  preferredPaymentChannelCode: string | null;
  preferredPaymentChannelName: string | null;
  paymentHandoffUrl: string;
  isSimulated: boolean;
  sonarHasNoAnswer: boolean;
  sonarReminderAcknowledged: boolean;
  createdAtIso: string;
  createdAtLabel: string;
}

export interface InvestmentOrderWorkspaceData {
  sessionUser: {
    id: string;
    fullName: string;
    email: string;
    accountType: AccountType;
  };
  prerequisites: {
    allFulfilled: boolean;
    items: OrderPrerequisiteItem[];
    blockingMessage: string | null;
  };
  products: OrderableRdpuProduct[];
  preselectedProductId: string | null;
  paymentChannels: PaymentChannelOption[];
  recentOrders: InvestmentOrderSummary[];
  focusedOrder: InvestmentOrderSummary | null;
  purchaseTermsVersion: string;
}

export type InvestmentOrderWorkspaceInitialState =
  | { kind: 'ready'; data: InvestmentOrderWorkspaceData }
  | {
      kind: 'forbidden';
      sessionUser: {
        id: string;
        fullName: string;
        email: string;
        accountType: AccountType;
      };
      message: string;
    }
  | {
      kind: 'role_not_allowed';
      sessionUser: {
        id: string;
        fullName: string;
        email: string;
        accountType: AccountType;
      };
      message: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: {
        id: string;
        fullName: string;
        email: string;
        accountType: AccountType;
      };
      message: string;
    };

export interface InvestmentOrderFieldErrors {
  productId?: string;
  orderAmount?: string;
  investorAccountStatus?: string;
  purchaseTermsAccepted?: string;
  paymentChannelCode?: string;
  sonarReflection?: string;
}

export type CreateInvestmentOrderActionResult =
  | {
      ok: true;
      order: InvestmentOrderSummary;
      workspace: InvestmentOrderWorkspaceData;
      idempotentHit: boolean;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'ROLE_NOT_ALLOWED'
        | 'PREREQUISITE_NOT_MET'
        | 'PRODUCT_UNAVAILABLE'
        | 'VALIDATION_ERROR'
        | 'PAYMENT_CHANNEL_INVALID'
        | 'SAVE_FAILED';
      message: string;
      fieldErrors?: InvestmentOrderFieldErrors;
    };

export type ReloadInvestmentOrderActionResult =
  | {
      ok: true;
      workspace: InvestmentOrderWorkspaceData;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'ROLE_NOT_ALLOWED' | 'LOAD_FAILED';
      message: string;
    };

export type SimulateOrderSettlementActionResult =
  | {
      ok: true;
      order: InvestmentOrderSummary;
      workspace: InvestmentOrderWorkspaceData;
      idempotentHit: boolean;
      allocatedUnits: number;
      navPerUnit: number;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'ROLE_NOT_ALLOWED'
        | 'PROTOTYPE_DISABLED'
        | 'VALIDATION_ERROR'
        | 'NOT_FOUND'
        | 'FORBIDDEN'
        | 'INVALID_ORDER_STATE'
        | 'SAVE_FAILED';
      message: string;
    };
