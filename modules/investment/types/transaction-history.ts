import type { AuthSessionUser } from '@/modules/auth/types/login';
import type {
  InstructionHistoryActionType,
  InstructionLifecycleStatus,
  InstructionRequestStatus,
} from './orca-stream';

export type TransactionSourceType = 'ORCA_STREAM_PAYROLL' | 'PARTNER_DIRECT';

export type PayrollProcessingStatus =
  | 'NOT_APPLICABLE'
  | 'PENDING_PAYROLL'
  | 'SUBMITTED_SANDBOX'
  | 'PAYROLL_CONFIRMED'
  | 'PAYROLL_DELAYED'
  | 'PAYROLL_FAILED';

export type PartnerTransactionStatus =
  | 'UNCONFIRMED'
  | 'PENDING_PARTNER'
  | 'PROCESSING'
  | 'DELAYED'
  | 'CONFIRMED'
  | 'FAILED';

export type TransactionStatusSource =
  | 'INTERNAL_ORCA'
  | 'HRIS_SANDBOX'
  | 'PARTNER_API'
  | 'PARTNER_WEBHOOK';

export type TransactionEventStageType =
  | 'INSTRUCTION'
  | 'PAYROLL'
  | 'PARTNER_TRANSACTION';

export type TransactionEventIngestionStatus =
  | 'APPLIED'
  | 'IGNORED_OUT_OF_ORDER'
  | 'QUARANTINED_INVALID'
  | 'UNMATCHED_RECONCILIATION';

/**
 * Status ringkas untuk tampilan daftar & filter PB-19.
 * Aturan AC-5: `CONFIRMED` hanya boleh digunakan jika `isPartnerConfirmed === true`.
 */
export type DisplayTransactionStatus =
  | 'PENDING_PAYROLL'
  | 'PROCESSING'
  | 'UNCONFIRMED'
  | 'DELAYED'
  | 'CONFIRMED'
  | 'FAILED';

export type HistoryRecordType = 'INSTRUCTION' | 'TRANSACTION';

export type HistoryRecordTypeFilter = 'ALL' | HistoryRecordType;

export type HistoryStatusFilter = 'ALL' | DisplayTransactionStatus;

export type HistoryDateRangeFilter = 'ALL' | '30D' | '90D' | '180D' | 'CUSTOM';

export type StatusTone = 'success' | 'warning' | 'error' | 'info' | 'muted';

export interface TransactionHistoryFilterParams {
  recordType: HistoryRecordTypeFilter;
  status: HistoryStatusFilter;
  dateRange: HistoryDateRangeFilter;
  startDate?: string | null;
  endDate?: string | null;
  query?: string | null;
  page: number;
  pageSize: number;
}

export interface TransactionEventItem {
  id: string;
  eventSource: TransactionStatusSource;
  eventSourceLabel: string;
  stageType: TransactionEventStageType;
  externalEventId: string | null;
  rawStatus: string | null;
  normalizedStatus: string;
  responseCode: string | null;
  safeMessage: string;
  followUpGuidance: string | null;
  ingestionStatus: TransactionEventIngestionStatus;
  sourceUpdatedAt: string | null;
  receivedAt: string;
}

export interface InstructionHistorySnapshotItem {
  id: string;
  changeRequestRef: string;
  actionType: InstructionHistoryActionType;
  versionNumber: number;
  previousStatus: InstructionLifecycleStatus | null;
  newStatus: InstructionLifecycleStatus;
  requestStatus: InstructionRequestStatus;
  effectiveDate: string;
  reason: string | null;
  createdAt: string;
}

export interface TransactionHistoryRecord {
  id: string;
  referenceCode: string;
  recordType: HistoryRecordType;
  transactionSource: TransactionSourceType;
  instructionId: string | null;
  instructionReferenceCode: string | null;
  instructionVersion: number | null;
  /** Produk & nominal bersifat nullable (AF-03: tampilkan "Tidak tersedia", jangan dikarang). */
  productId: string | null;
  productName: string | null;
  requestedAmountIdr: number | null;
  confirmedAmountIdr: number | null;
  unitCount: number | null;
  navPerUnit: number | null;
  currency: string;
  periodYearMonth: string | null;
  /** Tanggal kejadian utama (scheduledDate / transactionDate / createdAt). */
  eventDate: string;
  scheduledDate: string | null;
  payrollProcessedAt: string | null;
  transactionDate: string | null;
  settledAt: string | null;
  /** Pemisahan 3 status wajib (us19 & wf19). */
  instructionStatus: InstructionLifecycleStatus | null;
  payrollStatus: PayrollProcessingStatus;
  partnerTransactionStatus: PartnerTransactionStatus;
  isPartnerConfirmed: boolean;
  displayStatus: DisplayTransactionStatus;
  /** Metadata sumber & pembaruan (bedakan sourceUpdatedAt dan lastReceivedAt). */
  statusSource: TransactionStatusSource;
  statusSourceLabel: string;
  partnerName: string | null;
  externalTransactionRef: string | null;
  rawPartnerStatus: string | null;
  rawResponseCode: string | null;
  sourceUpdatedAt: string | null;
  lastReceivedAt: string | null;
  /** Penjelasan aman & tindak lanjut (AF-04, AF-05, AF-06). */
  statusSummary: string | null;
  followUpGuidance: string | null;
  /** Penanda kasus khusus EF-03 & EF-05. */
  hasQuarantinedEvent: boolean;
  isUnmatchedInstruction: boolean;
  isSandboxSimulated: boolean;
  events: TransactionEventItem[];
  instructionHistories: InstructionHistorySnapshotItem[];
}

export interface TransactionHistorySummaryCounts {
  total: number;
  pendingPayroll: number;
  processing: number;
  unconfirmed: number;
  delayed: number;
  confirmed: number;
  failed: number;
}

export interface TransactionHistoryWorkspaceData {
  sessionUser: AuthSessionUser;
  companyName: string | null;
  hasActiveInstruction: boolean;
  activeInstructionCount: number;
  canSimulateSandbox: boolean;
  hasAnyHistory: boolean;
  lastUpdatedAt: string | null;
  syncDegraded: boolean;
  syncWarningMessage: string | null;
  filters: TransactionHistoryFilterParams;
  items: TransactionHistoryRecord[];
  totalFilteredCount: number;
  totalPages: number;
  summaryCounts: TransactionHistorySummaryCounts;
  selectedRecordId: string | null;
  selectedRecord: TransactionHistoryRecord | null;
}

export type TransactionHistoryErrorCode =
  | 'UNAUTHENTICATED'
  | 'INACTIVE_ACCOUNT'
  | 'ROLE_NOT_ALLOWED'
  | 'FORBIDDEN_NOT_OWNER'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'NO_ACTIVE_INSTRUCTION'
  | 'UNAVAILABLE';

export type LoadTransactionHistoryResult =
  | { ok: true; data: TransactionHistoryWorkspaceData }
  | {
      ok: false;
      code: TransactionHistoryErrorCode;
      message: string;
      reasonDetail?: string;
      actionHref?: string;
      actionLabel?: string;
    };

export type LoadTransactionDetailResult =
  | { ok: true; record: TransactionHistoryRecord }
  | {
      ok: false;
      code: TransactionHistoryErrorCode;
      message: string;
      reasonDetail?: string;
    };

export type SimulateSandboxTransactionsResult =
  | {
      ok: true;
      createdCount: number;
      skippedCount: number;
      message: string;
      data: TransactionHistoryWorkspaceData;
    }
  | {
      ok: false;
      code: TransactionHistoryErrorCode;
      message: string;
    };
