import type { AccountType } from '@/modules/auth/types/register';

export type OrderProcessingBadgeKey =
  | 'waiting_payment'
  | 'waiting_payroll_settlement'
  | 'held'
  | 'accepted'
  | 'processing'
  | 'rejected'
  | 'unconfirmed'
  | 'invalid_allocation'
  | 'confirmed';

export type OrderSettlementActionType =
  | 'SUBMIT_ACCEPTED'
  | 'MARK_PROCESSING'
  | 'SETTLE_ALLOCATE'
  | 'REJECT_BY_PARTNER'
  | 'PARTNER_TIMEOUT'
  | 'INVALID_ALLOCATION'
  | 'CHECK_STATUS';

export interface OrderProcessingItem {
  id: string;
  referenceCode: string;
  orderSource: 'DIRECT_PURCHASE' | 'PAYROLL_SETTLEMENT';
  sourceLabel: string;
  productId: string;
  productCode: string;
  productName: string;
  partnerId: string;
  partnerName: string;
  maskedInvestorAccountLabel: string;
  orderAmountIdr: number;
  orderStatus: string;
  fundingStatus: string;
  partnerProcessingStatus: string;
  allocationStatus: string;
  badgeKey: OrderProcessingBadgeKey;
  /** Tahap 0..4 untuk indikator tahapan vertikal wf31/mo31 */
  completedStageCount: number;
  stageWarningTone: 'warning' | 'error' | null;
  bannerTone: 'info' | 'warning' | 'error' | 'success';
  bannerMessage: string;
  externalOrderRef: string | null;
  partnerAllocationRef: string | null;
  rawPartnerStatus: string | null;
  allocatedUnits: number | null;
  navPerUnit: number | null;
  allocatedAmountIdr: number | null;
  navDateLabel: string | null;
  partnerTransactionDateLabel: string | null;
  statusReasonSafe: string | null;
  isSimulated: boolean;
  updatedAtLabel: string;
  createdAtLabel: string;
}

export interface OrderProcessingWorkspaceData {
  sessionUser: {
    id: string;
    fullName: string;
    email: string;
    accountType: AccountType;
  };
  orders: OrderProcessingItem[];
  focusedOrder: OrderProcessingItem | null;
  confirmedInvestmentCount: number;
  lastPortfolioSyncLabel: string | null;
}

export type OrderProcessingInitialState =
  | { kind: 'ready'; data: OrderProcessingWorkspaceData }
  | {
      kind: 'admin_aggregate_only';
      sessionUser: {
        id: string;
        fullName: string;
        email: string;
        accountType: AccountType;
      };
      message: string;
    }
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
      kind: 'load_failed';
      sessionUser: {
        id: string;
        fullName: string;
        email: string;
        accountType: AccountType;
      };
      message: string;
    };

export type ProcessOrderSettlementActionResult =
  | {
      ok: true;
      order: OrderProcessingItem;
      workspace: OrderProcessingWorkspaceData;
      idempotentHit: boolean;
      allocatedUnits: number | null;
      navPerUnit: number | null;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'ROLE_NOT_ALLOWED'
        | 'FORBIDDEN'
        | 'NOT_FOUND'
        | 'VALIDATION_ERROR'
        | 'FUNDING_UNCONFIRMED'
        | 'INVESTOR_ACCOUNT_INACTIVE'
        | 'PRODUCT_UNAVAILABLE'
        | 'OUT_OF_ORDER_STATUS'
        | 'INVALID_ORDER_STATE'
        | 'SAVE_FAILED';
      message: string;
    };
