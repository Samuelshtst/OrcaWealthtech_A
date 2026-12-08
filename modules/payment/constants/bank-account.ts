import type { BankAccountStatus, BankAccountVerificationStatus } from '../types/bank-account';
import type { PaymentChannelCategory, PaymentTransactionStatus } from '../types/bank-account';

export const PAYMENT_ACCOUNT_PATH = '/pembayaran-rekening';

export const ORDER_PROCESSING_PATH = '/pesanan/status';

export const REDEMPTION_PATH = '/portofolio/penjualan-kembali';

export function buildOrderProcessingDetailPath(orderId: string): string {
  return `${ORDER_PROCESSING_PATH}/${encodeURIComponent(orderId)}`;
}

export function buildRedemptionDetailPath(redemptionId: string): string {
  return `${REDEMPTION_PATH}/${encodeURIComponent(redemptionId)}`;
}

export const SUPPORTED_BANKS = [
  { code: 'BCA', name: 'PT Bank Central Asia Tbk (BCA)' },
  { code: 'MANDIRI', name: 'PT Bank Mandiri (Persero) Tbk' },
  { code: 'BRI', name: 'PT Bank Rakyat Indonesia (Persero) Tbk' },
  { code: 'BNI', name: 'PT Bank Negara Indonesia (Persero) Tbk' },
  { code: 'BSI', name: 'PT Bank Syariah Indonesia Tbk' },
  { code: 'CIMB', name: 'PT Bank CIMB Niaga Tbk' },
  { code: 'PERMATA', name: 'PT Bank Permata Tbk' },
] as const;

export const PB30_AUDIT_ACTIONS = {
  bankSubmitted: 'payment.bank_account.submitted',
  bankVerified: 'payment.bank_account.verified',
  bankUpdated: 'payment.bank_account.updated',
  bankReplaced: 'payment.bank_account.replaced',
  bankPrimarySet: 'payment.bank_account.primary_set',
  bankDeleted: 'payment.bank_account.deleted',
  bankNameMismatch: 'payment.bank_account.name_mismatch',
  paymentInstructionCreated: 'payment.instruction.created',
  paymentConfirmed: 'payment.transaction.confirmed',
  paymentFailed: 'payment.transaction.failed',
  paymentExpired: 'payment.transaction.expired',
  accessDenied: 'payment.account.access_denied',
} as const;

export const BANK_STATUS_META: Record<
  BankAccountStatus,
  { label: string; badgeVariant: 'success' | 'warning' | 'error' | 'muted' }
> = {
  ACTIVE: { label: 'Aktif · Utama', badgeVariant: 'success' },
  PENDING_VERIFICATION: { label: 'Menunggu Verifikasi', badgeVariant: 'warning' },
  REPLACED: { label: 'Digantikan', badgeVariant: 'muted' },
  REJECTED: { label: 'Ditolak', badgeVariant: 'error' },
  FAILED: { label: 'Verifikasi Gagal', badgeVariant: 'error' },
  INACTIVE: { label: 'Nonaktif', badgeVariant: 'muted' },
};

export const BANK_VERIFICATION_STATUS_LABELS: Record<BankAccountVerificationStatus, string> = {
  PENDING: 'Menunggu Verifikasi',
  VERIFIED: 'Terverifikasi · Cocok KYC',
  NAME_MISMATCH: 'Nama Tidak Cocok KYC',
  FAILED: 'Verifikasi Gagal',
  UNCONFIRMED_TIMEOUT: 'Belum Terkonfirmasi',
};

export const PAYMENT_TX_STATUS_META: Record<
  PaymentTransactionStatus,
  { label: string; badgeVariant: 'success' | 'warning' | 'error' | 'info' | 'muted' }
> = {
  INITIATED: { label: 'Menunggu Pembayaran', badgeVariant: 'warning' },
  PENDING: { label: 'Menunggu Pembayaran', badgeVariant: 'warning' },
  CONFIRMED: { label: 'Pembayaran Terkonfirmasi', badgeVariant: 'success' },
  EXPIRED: { label: 'Kedaluwarsa', badgeVariant: 'error' },
  FAILED: { label: 'Pembayaran Gagal', badgeVariant: 'error' },
  CANCELED: { label: 'Dibatalkan', badgeVariant: 'muted' },
  UNCONFIRMED_TIMEOUT: { label: 'Belum Terkonfirmasi', badgeVariant: 'warning' },
};

export const PAYMENT_CHANNEL_CATEGORY_LABELS: Record<PaymentChannelCategory, string> = {
  VIRTUAL_ACCOUNT: 'Virtual Account / Transfer Bank',
  BANK_TRANSFER: 'Transfer Bank',
  QRIS: 'QRIS',
  EWALLET: 'E-Wallet',
};

export const PB30_COPY = {
  pageTitle: 'Pembayaran & Rekening Bank',
  tabPayment: 'Pembayaran',
  tabBank: 'Rekening Utama',
  simulationBanner:
    'Mode simulasi: respons penyedia pembayaran dan verifikasi rekening bukan transaksi riil.',
  nonCustodialNote:
    'Orca tidak menampung dana investasi. Pembayaran dan pencairan mengikuti mekanisme penyedia pembayaran, mitra investasi, dan Bank Kustodian.',
  paymentConfirmedNotice:
    'Pembayaran terkonfirmasi. Pemrosesan investasi berjalan terpisah di PB-31 dan belum berarti unit sudah dialokasikan.',
  paymentPendingNotice:
    'Instruksi pembayaran dibuat. Selesaikan sebelum batas waktu; status berhasil hanya setelah penyedia mengonfirmasi.',
  noChannelsMessage: 'Metode pembayaran belum tersedia. Silakan coba lagi nanti.',
  noPendingOrdersMessage:
    'Belum ada pesanan yang menunggu pembayaran. Buat pesanan pembelian produk RDPU terlebih dahulu.',
  noBankMessage:
    'Belum ada rekening utama. Tambah Rekening untuk menerima hasil pencairan penjualan kembali.',
  kycRequiredMessage:
    'Selesaikan verifikasi KYC terlebih dahulu agar sistem dapat mencocokkan nama pemilik rekening dengan identitas terverifikasi Anda.',
  nameMismatchMessage:
    'Nama pemilik rekening tidak sesuai identitas terverifikasi KYC Anda. Gunakan rekening atas nama sendiri.',
  replaceConfirmTitle: 'Ganti Rekening Utama?',
  replaceConfirmDescription:
    'Rekening lama tetap aktif sampai rekening baru berhasil diverifikasi dan ditetapkan sebagai rekening utama.',
  activeRedemptionSnapshotInfo:
    'Permintaan penjualan kembali yang sedang berjalan tetap menggunakan rekening tujuan yang telah terikat sebelumnya.',
  auditRecordedToast:
    'Perubahan rekening utama tercatat pada riwayat aktivitas akun Anda.',
} as const;
