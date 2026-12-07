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
  isSimulated: boolean;
  verifiedAtIso: string | null;
  activatedAtIso: string | null;
  createdAtIso: string;
}

export interface BankAccountFieldErrors {
  bankCode?: string;
  bankName?: string;
  accountNumber?: string;
  accountHolderName?: string;
}

export type RegisterBankAccountActionResult =
  | {
      ok: true;
      bankAccount: UserBankAccountSummary;
      replacedPreviousAccountId: string | null;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'ROLE_NOT_ALLOWED'
        | 'VALIDATION_ERROR'
        | 'DUPLICATE_ACTIVE_ACCOUNT'
        | 'SAVE_FAILED';
      message: string;
      fieldErrors?: BankAccountFieldErrors;
    };

export type LoadPrimaryBankAccountActionResult =
  | {
      ok: true;
      primaryAccount: UserBankAccountSummary | null;
      accounts: UserBankAccountSummary[];
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'ROLE_NOT_ALLOWED' | 'LOAD_FAILED';
      message: string;
    };

export interface BankAccountHandoffOrder {
  id: string;
  referenceCode: string;
  productName: string;
  orderAmountIdr: number;
  orderStatus: string;
  preferredPaymentChannelName: string | null;
}

export interface BankAccountWorkspaceData {
  sessionUser: {
    id: string;
    fullName: string;
    email: string;
    accountType: AccountType;
  };
  primaryAccount: UserBankAccountSummary | null;
  accounts: UserBankAccountSummary[];
  handoffOrder: BankAccountHandoffOrder | null;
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
