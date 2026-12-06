import type {
  CancellationRefundRequestStatus,
  FailureSimulationScenario,
  IncidentFailureCategory,
  IncidentStatus,
  ReconciliationBatchScenario,
  ReconciliationFilterKey,
  ReconciliationMatchStatus,
  ReconciliationReviewStatus,
  ReconciliationSourceType,
  SourceTransactionType,
} from '../types/reconciliation';

export const RECONCILIATION_PATH = '/penanganan-transaksi';

export function buildIncidentDetailPath(incidentId: string): string {
  return `${RECONCILIATION_PATH}/${encodeURIComponent(incidentId)}`;
}

export const PAYMENT_AUDIT_ACTIONS = {
  incidentCaptured: 'payment.incident.captured',
  incidentAccessDenied: 'payment.incident.access_denied',
  refundRequested: 'payment.refund.requested',
  refundStatusUpdated: 'payment.refund.status_updated',
  refundIneligibleDenied: 'payment.refund.ineligible_denied',
  reconciliationBatchRun: 'payment.reconciliation.batch_run',
  reconciliationBatchIncomplete: 'payment.reconciliation.batch_incomplete',
  reconciliationRetryExecuted: 'payment.reconciliation.retry_executed',
  reconciliationRefundMarked: 'payment.reconciliation.refund_marked',
  reconciliationManuallyResolved: 'payment.reconciliation.manually_resolved',
  reconciliationAccessDenied: 'payment.reconciliation.access_denied',
} as const;

export const SOURCE_TRANSACTION_LABELS: Record<SourceTransactionType, string> = {
  PAYMENT: 'Pembayaran Pembelian',
  PURCHASE_ORDER: 'Pesanan Pembelian Investasi',
  PAYROLL_CONTRIBUTION: 'Kontribusi Siklus Payroll',
  PAYROLL_SETTLEMENT: 'Penyelesaian Dana Payroll',
  REDEMPTION: 'Penjualan Kembali & Pencairan',
  UNKNOWN_EXTERNAL: 'Referensi Eksternal Tak Dikenal',
};

export const FAILURE_CATEGORY_LABELS: Record<IncidentFailureCategory, string> = {
  PAYMENT_FAILED: 'Pembayaran Gagal',
  PAYMENT_EXPIRED: 'Pembayaran Kedaluwarsa',
  PARTNER_REJECTED: 'Ditolak Mitra Investasi',
  PARTNER_FAILED: 'Pemrosesan Mitra Gagal',
  PAYROLL_MISMATCH: 'Ketidaksesuaian Payroll',
  SETTLEMENT_DISCREPANCY: 'Selisih Penyelesaian Dana',
  TIMEOUT_UNCONFIRMED: 'Timeout / Belum Terkonfirmasi',
  INVALID_CALLBACK: 'Callback Tidak Valid',
};

export const INCIDENT_STATUS_META: Record<
  IncidentStatus,
  { label: string; variant: 'error' | 'warning' | 'info' | 'success' | 'muted' }
> = {
  OPEN: { label: 'Gagal', variant: 'error' },
  IN_REVIEW: { label: 'Perlu Pemeriksaan', variant: 'warning' },
  WAITING_PARTNER: { label: 'Menunggu Mitra', variant: 'info' },
  RESOLVED: { label: 'Terselesaikan', variant: 'success' },
  CLOSED: { label: 'Ditutup', variant: 'muted' },
};

export const REFUND_STATUS_META: Record<
  CancellationRefundRequestStatus,
  { label: string; variant: 'error' | 'warning' | 'info' | 'success' | 'muted' }
> = {
  REQUESTED: { label: 'Diajukan', variant: 'info' },
  SUBMITTED: { label: 'Dikirim ke Penyedia', variant: 'info' },
  PROCESSING: { label: 'Diproses', variant: 'warning' },
  APPROVED: { label: 'Disetujui Penyedia', variant: 'info' },
  REJECTED: { label: 'Refund Ditolak', variant: 'error' },
  COMPLETED: { label: 'Refund Selesai', variant: 'success' },
  FAILED: { label: 'Refund Gagal', variant: 'error' },
};

export const RECONCILIATION_MATCH_META: Record<
  ReconciliationMatchStatus,
  { label: string; variant: 'success' | 'warning' | 'error' | 'info' | 'muted' }
> = {
  MATCHED: { label: 'Cocok', variant: 'success' },
  MISMATCH_AMOUNT: { label: 'Selisih Nominal', variant: 'warning' },
  MISMATCH_STATUS: { label: 'Selisih Status', variant: 'warning' },
  MISMATCH_TIMESTAMP: { label: 'Selisih Waktu', variant: 'warning' },
  MISMATCH_MULTIPLE: { label: 'Selisih Ganda', variant: 'error' },
  UNMATCHED_INTERNAL: { label: 'Tidak Lengkap (Internal)', variant: 'error' },
  UNMATCHED_EXTERNAL: { label: 'Tidak Ditemukan di Orca', variant: 'error' },
  NEEDS_REVIEW: { label: 'Perlu Pemeriksaan', variant: 'warning' },
};

export const RECONCILIATION_REVIEW_META: Record<
  ReconciliationReviewStatus,
  { label: string; variant: 'success' | 'warning' | 'error' | 'info' | 'muted' }
> = {
  NOT_REQUIRED: { label: 'Menunggu Konfirmasi', variant: 'info' },
  NEEDS_REVIEW: { label: 'Perlu Pemeriksaan', variant: 'warning' },
  IN_REVIEW: { label: 'Sedang Diperiksa', variant: 'info' },
  CONFIRMED_RESOLVED: { label: 'Selesai Terkonfirmasi', variant: 'success' },
  CLOSED: { label: 'Ditutup', variant: 'muted' },
};

export const RECONCILIATION_SOURCE_LABELS: Record<ReconciliationSourceType, string> = {
  PAYMENT_PROVIDER: 'Penyedia Pembayaran (Sandbox)',
  INVESTMENT_PARTNER: 'Mitra Investasi RDPU (Sandbox)',
  PAYROLL_SETTLEMENT: 'Penyaluran Dana Payroll (Sandbox)',
};

export const RECONCILIATION_FILTER_OPTIONS: ReadonlyArray<{
  key: ReconciliationFilterKey;
  label: string;
}> = [
  { key: 'ALL', label: 'Semua' },
  { key: 'MATCHED', label: 'Cocok' },
  { key: 'NEEDS_REVIEW', label: 'Perlu Pemeriksaan' },
  { key: 'INCOMPLETE', label: 'Tidak Lengkap' },
  { key: 'RESOLVED', label: 'Terselesaikan' },
];

export const FAILURE_SIMULATION_OPTIONS: ReadonlyArray<{
  value: FailureSimulationScenario;
  label: string;
  description: string;
}> = [
  {
    value: 'payroll_received_order_failed',
    label: 'Dana Payroll Diterima, Order Mitra Gagal',
    description:
      'Dana payroll terkonfirmasi masuk, tetapi pembuatan atau alokasi order RDPU pada mitra gagal sehingga perlu tindak lanjut.',
  },
  {
    value: 'redemption_transfer_failed',
    label: 'Gagal Transfer Pencairan (Redemption)',
    description:
      'Unit RDPU terjual, namun transfer pencairan ke rekening bank utama investor gagal pada kanal kliring penyedia.',
  },
  {
    value: 'payment_purchase_failed',
    label: 'Pembayaran Pembelian Gagal / Kedaluwarsa',
    description:
      'Pembayaran pembelian langsung gagal terkonfirmasi oleh penyedia pembayaran dan memenuhi syarat pengajuan refund.',
  },
  {
    value: 'settlement_amount_discrepancy',
    label: 'Selisih Nominal Rekonsiliasi Payroll',
    description:
      'Nominal yang diterima mitra berbeda dari catatan Orca sehingga ditahan untuk pemeriksaan admin operasional.',
  },
];

export const BATCH_SIMULATION_OPTIONS: ReadonlyArray<{
  value: ReconciliationBatchScenario;
  label: string;
}> = [
  { value: 'mixed_discrepancy', label: 'Campuran (Cocok + Selisih Nominal/Status)' },
  { value: 'all_matched', label: 'Seluruh Data Cocok (Menunggu Konfirmasi)' },
  { value: 'external_unmatched', label: 'Ada Referensi Eksternal Tak Ditemukan' },
  { value: 'provider_timeout', label: 'Simulasi Timeout Penyedia (Tidak Lengkap)' },
];

/**
 * Microcopy Bahasa Indonesia baku (sapaan "Anda") selaras wf35-penanganan-transaksi-gagal-dan-rekonsiliasi.md.
 */
export const RECONCILIATION_COPY = {
  userPageTitle: 'Transaksi Bermasalah',
  userPageSubtitle:
    'Pantau transaksi yang gagal atau memerlukan tindak lanjut beserta status permintaan refund Anda.',
  operatorPageTitle: 'Penanganan Transaksi Gagal & Rekonsiliasi',
  operatorPageSubtitle:
    'Cocokkan data transaksi Orca dengan penyedia pembayaran/mitra investasi dan tindak lanjuti ketidaksesuaian secara teraudit.',
  operatorBreadcrumb: 'Operasional / Rekonsiliasi',
  simulationBanner:
    'Mode simulasi: ini bukan transaksi finansial riil dan bukan pengembalian dana sungguhan.',
  refundSeparatedNote: 'Status refund dicatat terpisah dari status investasi.',
  orcaRoleDisclaimer: (providerName: string) =>
    `Dana dikembalikan oleh ${providerName}, bukan Orca.`,
  waitingSourceOfTruthNote:
    'Status final menunggu konfirmasi sumber berwenang. Sistem tidak mengubah selisih menjadi berhasil secara otomatis.',
  originalSnapshotsNote: 'Data asli kedua sumber tersimpan utuh dan tidak saling menimpa.',

  // Empty & status states
  emptyUserTitle: 'Tidak ada transaksi bermasalah',
  emptyUserDescription:
    'Transaksi gagal akan tampil di sini beserta langkah tindak lanjutnya.',
  emptyUserCta: 'Ke Riwayat Transaksi',
  emptyOperatorTitle: 'Belum ada transaksi bermasalah atau item rekonsiliasi',
  emptyOperatorDescription:
    'Jalankan rekonsiliasi atau tangkap skenario simulasi transaksi gagal untuk mulai memeriksa data.',

  // Validasi & feedback (wf35)
  notesRequiredError: 'Catatan pemeriksaan wajib diisi (minimal 10 karakter).',
  sourceConfirmationRequiredError:
    'Konfirmasi sumber berwenang wajib dicentang sebelum menyelesaikan selisih secara manual.',
  sessionExpired: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
  unauthorizedOperator: 'Anda tidak memiliki akses untuk tindakan ini.',
  unauthorizedTransaction: 'Anda tidak memiliki akses ke transaksi ini.',
  loadFailed: 'Data transaksi belum dapat dimuat. Silakan coba lagi.',
  loadingData: 'Memuat data transaksi...',
  runningReconciliation: 'Menjalankan rekonsiliasi...',
  submittingRefund: 'Mengirim Permintaan...',
  submittingResolution: 'Menyimpan Penyelesaian...',

  providerTimeoutBanner:
    'Data pembanding belum dapat diambil. Rekonsiliasi ditandai tidak lengkap dan dapat dijalankan ulang.',
  refundNotEligiblePrefix:
    'Transaksi ini belum memenuhi syarat pembatalan atau refund.',
  refundProcessingNote:
    'Refund sedang diproses penyedia. Dana belum dikembalikan.',
  refundRejectedNote: 'Status transaksi tetap mengikuti sumber.',
  resolutionSavedToast:
    'Hasil rekonsiliasi tersimpan. Riwayat transaksi dan audit aktivitas diperbarui.',
} as const;
