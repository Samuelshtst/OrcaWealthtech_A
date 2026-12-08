import type { AccountType } from '@/modules/auth/types/register';

export type BankAccountStatus =
  | 'PENDING_VERIFICATION'
  | 'ACTIVE'
  | 'REPLACED'
  | 'REJECTED'
  | 'FAILED'
  | 'INACTIVE';

export type BankAccountVerificationStatus =
  | 'PENDING'
  | 'VERIFIED'
  | 'NAME_MISMATCH'
  | 'FAILED'
  | 'UNCONFIRMED_TIMEOUT';

export type BankAccountNameMatchStatus = 'PENDING' | 'MATCHED' | 'MISMATCH';

export type PaymentChannelCategory =
  | 'VIRTUAL_ACCOUNT'
  | 'BANK_TRANSFER'
  | 'QRIS'
  | 'EWALLET';

export type PaymentTransactionStatus =
  | 'INITIATED'
  | 'PENDING'
  | 'CONFIRMED'
  | 'EXPIRED'
  | 'FAILED'
  | 'CANCELED'
  | 'UNCONFIRMED_TIMEOUT';

export type PaymentSimulationOutcome =
  | 'CONFIRMED'
  | 'EXPIRED'
  | 'FAILED'
  | 'UNCONFIRMED_TIMEOUT'
  | 'DUPLICATE_CALLBACK';

export type BankVerificationSimulationOutcome =
  | 'VERIFIED'
  | 'NAME_MISMATCH'
  | 'FAILED'
  | 'UNCONFIRMED_TIMEOUT';

export interface UserBankAccountSummary {
  id: string;
  bankCode: string;
  bankName: string;
  accountNumberMasked: string;
  accountHolderName: string;
  verifiedHolderName: string | null;
  isPrimary: boolean;
  status: BankAccountStatus;
  verificationStatus: BankAccountVerificationStatus;
  nameMatchStatus: BankAccountNameMatchStatus;
  rejectionReasonSafe: string | null;
  isSimulated: boolean;
  hasActiveRedemption: boolean;
  hasHistoricalRedemption: boolean;
  verifiedAtIso: string | null;
  activatedAtIso: string | null;
  createdAtIso: string;
}

export interface BankAccountFieldErrors {
  bankCode?: string;
  bankName?: string;
  accountNumber?: string;
  accountHolderName?: string;
  accountId?: string;
}

export interface PaymentChannelSummary {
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

export interface PaymentTransactionSummary {
  id: string;
  referenceCode: string;
  orderId: string;
  channelCode: string;
  channelName: string;
  channelCategory: PaymentChannelCategory;
  providerName: string;
  externalPaymentRef: string | null;
  amountIdr: number;
  adminFeeIdr: number;
  totalPayableAmountIdr: number;
  paymentDestinationMasked: string | null;
  paymentCodeDisplay: string | null;
  instructions: string[];
  status: PaymentTransactionStatus;
  rawProviderStatus: string | null;
  isSimulated: boolean;
  expiresAtIso: string | null;
  expiresAtLabel: string | null;
  paidAtIso: string | null;
  confirmedAtIso: string | null;
  confirmedAtLabel: string | null;
  safeErrorSummary: string | null;
  createdAtIso: string;
}

export interface BankAccountHandoffOrder {
  id: string;
  referenceCode: string;
  productName: string;
  productCode: string;
  partnerName: string;
  orderAmountIdr: number;
  orderStatus: string;
  fundingStatus: string;
  partnerProcessingStatus: string;
  allocationStatus: string;
  preferredPaymentChannelCode: string | null;
  preferredPaymentChannelName: string | null;
  createdAtLabel: string;
  latestPayment: PaymentTransactionSummary | null;
}

export interface BankAccountKycContext {
  isKycApproved: boolean;
  verifiedLegalName: string | null;
  kycStatus: string;
}

export interface BankAccountWorkspaceData {
  sessionUser: {
    id: string;
    fullName: string;
    email: string;
    accountType: AccountType;
  };
  kycContext: BankAccountKycContext;
  primaryAccount: UserBankAccountSummary | null;
  accounts: UserBankAccountSummary[];
  activeRedemptionCount: number;
  paymentChannels: PaymentChannelSummary[];
  payableOrders: BankAccountHandoffOrder[];
  handoffOrder: BankAccountHandoffOrder | null;
  initialTab: 'payment' | 'bank';
}

export type BankAccountWorkspaceInitialState =
  | { kind: 'ready'; data: BankAccountWorkspaceData }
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

export type RegisterBankAccountActionResult =
  | {
      ok: true;
      bankAccount: UserBankAccountSummary;
      accounts: UserBankAccountSummary[];
      primaryAccount: UserBankAccountSummary | null;
      replacedPreviousAccountId: string | null;
      activeRedemptionNotice: string | null;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'ROLE_NOT_ALLOWED'
        | 'KYC_NOT_VERIFIED'
        | 'NAME_MISMATCH'
        | 'VALIDATION_ERROR'
        | 'DUPLICATE_ACTIVE_ACCOUNT'
        | 'SAVE_FAILED';
      message: string;
      fieldErrors?: BankAccountFieldErrors;
    };

export type MutateBankAccountActionResult =
  | {
      ok: true;
      bankAccount: UserBankAccountSummary | null;
      accounts: UserBankAccountSummary[];
      primaryAccount: UserBankAccountSummary | null;
      activeRedemptionNotice: string | null;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'ROLE_NOT_ALLOWED'
        | 'FORBIDDEN'
        | 'NOT_FOUND'
        | 'KYC_NOT_VERIFIED'
        | 'NAME_MISMATCH'
        | 'VALIDATION_ERROR'
        | 'INVALID_STATE'
        | 'SAVE_FAILED';
      message: string;
      fieldErrors?: BankAccountFieldErrors;
    };

export type LoadPrimaryBankAccountActionResult =
  | {
      ok: true;
      primaryAccount: UserBankAccountSummary | null;
      accounts: UserBankAccountSummary[];
      kycContext: BankAccountKycContext;
      activeRedemptionCount: number;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'ROLE_NOT_ALLOWED' | 'LOAD_FAILED';
      message: string;
    };

export type PaymentInstructionActionResult =
  | {
      ok: true;
      payment: PaymentTransactionSummary;
      order: BankAccountHandoffOrder;
      idempotentHit: boolean;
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
        | 'INVALID_ORDER_STATE'
        | 'CHANNEL_UNAVAILABLE'
        | 'PROVIDER_FAILED'
        | 'SAVE_FAILED';
      message: string;
    };
