import { formatRupiah } from '@/shared/lib/format';
import type { InvestmentOrderStatus, PaymentChannelCategory } from '../types/investment-order';

export const INVESTMENT_ORDER_PATH = '/pesan-investasi';
export const PAYMENT_HANDOFF_PATH = '/pembayaran-rekening';
export const PURCHASE_TERMS_VERSION = '2026-12-rdpu-purchase-v1';
export const SONAR_REFLECTION_VERSION = 'v1.0';

/** Ketentuan transaksi pembelian langsung RDPU (selaras mo29 & us29). */
export const INVESTMENT_ORDER_LIMITS = {
  maxAmountIdr: 500_000_000,
  stepAmountIdr: 10_000,
} as const;

/** 3 Pertanyaan Refleksi Wajib Orca Sonar sesuai us29 AC-6 & wf29. */
export const SONAR_PURCHASE_QUESTIONS = [
  {
    key: 'goal_alignment',
    text: 'Apakah pembelian ini sesuai dengan tujuan investasi Anda?',
  },
  {
    key: 'risk_understanding',
    text: 'Apakah Anda sudah memahami risiko produk investasi yang akan dibeli?',
  },
  {
    key: 'anti_fomo_decision',
    text: 'Apakah keputusan membeli ini sudah dipertimbangkan dan bukan sekadar karena takut tertinggal tren (FOMO)?',
  },
] as const;

/** Kode aksi audit PB-29 (PB-25 append-only). */
export const INVESTMENT_ORDER_AUDIT_ACTIONS = {
  created: 'investment.order.created',
  rejectedPrerequisite: 'investment.order.prerequisite_denied',
  accessDenied: 'investment.order.access_denied',
  settledSimulated: 'investment.order.settlement_simulated',
} as const;

export const DEFAULT_ORDER_SETTLEMENT_NAV_IDR = 1500;

export const INVESTMENT_ORDER_STATUS_META: Record<
  InvestmentOrderStatus,
  {
    badgeLabel: string;
    badgeVariant: 'muted' | 'warning' | 'success' | 'error' | 'info';
  }
> = {
  PENDING_PAYMENT: {
    badgeLabel: 'Menunggu Pembayaran',
    badgeVariant: 'warning',
  },
  FUNDING_CONFIRMED: {
    badgeLabel: 'Dana Diterima',
    badgeVariant: 'info',
  },
  READY_FOR_SUBMISSION: {
    badgeLabel: 'Siap Diteruskan',
    badgeVariant: 'info',
  },
  PROCESSING: {
    badgeLabel: 'Diproses Mitra',
    badgeVariant: 'info',
  },
  COMPLETED: {
    badgeLabel: 'Selesai',
    badgeVariant: 'success',
  },
  EXPIRED: {
    badgeLabel: 'Kedaluwarsa',
    badgeVariant: 'muted',
  },
  CANCELED: {
    badgeLabel: 'Dibatalkan',
    badgeVariant: 'muted',
  },
  REJECTED: {
    badgeLabel: 'Ditolak Mitra',
    badgeVariant: 'error',
  },
  FAILED: {
    badgeLabel: 'Gagal',
    badgeVariant: 'error',
  },
};

export const PAYMENT_CHANNEL_CATEGORY_LABELS: Record<PaymentChannelCategory, string> = {
  VIRTUAL_ACCOUNT: 'Virtual Account',
  BANK_TRANSFER: 'Transfer Bank',
  QRIS: 'QRIS',
  EWALLET: 'E-Wallet',
};

/** Microcopy baku Bahasa Indonesia (sapaan "Anda") selaras wf29 & mo29. */
export const INVESTMENT_ORDER_COPY = {
  pageTitle: 'Beli Reksa Dana',
  breadcrumbRoot: 'Investasi',
  breadcrumbCurrent: 'Pesan Produk',
  simulationNotice: 'Mode simulasi: pesanan ini bukan transaksi sungguhan.',
  stepLabels: ['Produk', 'Refleksi', 'Konfirmasi', 'Pesanan'] as const,

  // Prasyarat A1-A3
  prereqHeading: 'Persyaratan Belum Terpenuhi',
  prereqIntro: 'Lengkapi persyaratan berikut sebelum membuat pesanan pembelian produk RDPU.',
  prereqKycMessage:
    'Verifikasi KYC Anda belum memenuhi syarat. Selesaikan KYC untuk melanjutkan.',
  prereqInvestorMessage:
    'Akun investor Anda belum aktif. Selesaikan pembukaan atau pengaitan akun investor.',
  prereqConsentMessage:
    'Persetujuan investasi belum diberikan atau sudah kedaluwarsa. Perbarui persetujuan Anda.',

  // Langkah 1: Produk & Nominal
  step1Heading: 'Pilih Produk dan Nominal',
  step1Intro: 'Pilih produk RDPU yang tersedia, lalu masukkan nominal pembelian.',
  productLegend: 'Pilih produk',
  riskInfoButton: 'Risiko & Info Penting',
  nominalLabel: 'Nominal pembelian',
  nominalPlaceholder: '1.000.000',
  paymentChannelLabel: 'Preferensi metode pembayaran (PB-30)',
  paymentChannelHelper:
    'Instruksi pembayaran dan verifikasi dana dilakukan pada langkah pembayaran (PB-30). Orca tidak menampung dana investasi.',
  emptyProductsTitle: 'Belum ada produk yang dapat dipesan',
  emptyProductsBody: 'Belum ada produk yang dapat dipesan. Silakan cek kembali nanti.',
  productUnavailableBanner:
    'Produk ini sedang tidak dapat dipesan. Silakan pilih produk lain atau aktifkan akun investor pada mitra terkait.',
  productLoadFailedBanner: 'Informasi produk belum dapat dimuat. Silakan coba lagi.',

  // Validasi Nominal A5 / AC-2
  nominalRequired: 'Masukkan nominal pembelian.',
  nominalBelowMin: (min: number) => `Nominal di bawah batas minimum ${formatRupiah(min)}.`,
  nominalAboveMax: (max: number) => `Nominal melebihi batas maksimum ${formatRupiah(max)}.`,
  nominalInvalidStep: (step: number) => `Nominal harus kelipatan ${formatRupiah(step)}.`,
  investorAccountRequired:
    'Status akun investor Anda harus Aktif pada mitra produk sebelum membuat pesanan.',

  // Langkah 2: Refleksi Orca Sonar
  step2Heading: 'Refleksi Singkat sebelum Membeli',
  step2Intro:
    'Jawab semua pertanyaan berikut. Jawaban Anda tidak otomatis menghalangi pesanan.',
  sonarIncompleteHint: 'Jawab ketiga pertanyaan untuk melanjutkan.',
  sonarReminderTitle: 'Pengingat Edukatif Orca Sonar',
  sonarReminderBody: (noCount: number) =>
    `Anda menjawab Tidak pada ${noCount} pertanyaan. Tinjau kembali tujuan dan risiko sebelum memutuskan. Anda tetap dapat melanjutkan.`,
  sonarNeutralNote: 'Ini bukan rekomendasi investasi.',
  sonarEditAnswersButton: 'Ubah Jawaban',
  sonarAcknowledgeLabel: 'Saya sudah membaca pengingat ini dan ingin melanjutkan.',
  sonarAcknowledgeError:
    'Centang pernyataan bahwa Anda telah membaca pengingat sebelum melanjutkan.',

  // Langkah 3: Ringkasan & Konfirmasi
  step3Heading: 'Ringkasan Pesanan',
  notSettledInfoBanner:
    'Pesanan belum berarti investasi berhasil. Pembayaran dilakukan di langkah berikutnya.',
  purchaseTermsLabel:
    'Saya menyetujui syarat dan ketentuan pembelian produk RDPU, telah membaca informasi risiko serta prospektus ringkas, dan memahami bahwa pesanan baru diproses setelah pembayaran terkonfirmasi.',
  purchaseTermsRequiredError:
    'Centang persetujuan syarat pembelian produk untuk mengonfirmasi pesanan.',
  confirmOrderButton: 'Konfirmasi Pesanan',
  confirmingOrderButton: 'Memproses Pesanan...',
  editOrderButton: 'Ubah',
  cancelOrderButton: 'Batalkan',
  cancelModalTitle: 'Batalkan pesanan?',
  cancelModalBody: 'Belum ada pesanan yang dibuat.',
  cancelModalConfirm: 'Ya, Batalkan',
  cancelModalKeep: 'Lanjutkan Memesan',
  saveFailedBanner: 'Pesanan belum berhasil dibuat. Silakan coba lagi.',

  // Langkah 4: Pesanan Dibuat
  step4Heading: 'Pesanan Dibuat',
  step4NotInvestedNote: 'Pesanan belum menjadi investasi. Belum ada dana yang dipindahkan.',
  proceedToPaymentButton: 'Lanjutkan ke Pembayaran',
  createAnotherOrderButton: 'Buat Pesanan Lain',
  orderCreatedToast: (refCode: string) =>
    `Pesanan dibuat dengan ID ${refCode}. Status: Menunggu Pembayaran. Belum ada dana yang dipindahkan.`,
  duplicateOrderToast: 'Pesanan Anda sudah tercatat. Menampilkan pesanan yang sama.',

  // Riwayat & Proteksi
  recentOrdersHeading: 'Pesanan Pembelian Langsung Anda',
  loadingProducts: 'Memuat produk investasi...',
  continueButton: 'Lanjutkan',
  backButton: 'Kembali',
  retryButton: 'Coba Lagi',
  forbiddenTitle: 'Akses ditolak',
  forbiddenMessage: 'Anda tidak memiliki akses ke pesanan ini.',
  forbiddenBackCta: 'Kembali ke Investasi',
  roleNotAllowedTitle: 'Pemesanan Produk Tidak Berlaku untuk Peran Ini',
  roleNotAllowedMessage:
    'Pemesanan pembelian produk investasi langsung hanya berlaku untuk akun Karyawan dan Customer Individu.',
} as const;

export function buildPaymentHandoffUrl(params: {
  orderId: string;
  referenceCode: string;
  paymentChannelCode?: string | null;
}): string {
  const qs = new URLSearchParams({
    orderRef: params.referenceCode,
    orderId: params.orderId,
  });
  if (params.paymentChannelCode) {
    qs.set('channel', params.paymentChannelCode);
  }
  return `${PAYMENT_HANDOFF_PATH}?${qs.toString()}`;
}

export function buildInvestmentOrderDetailPath(orderId: string): string {
  return `${INVESTMENT_ORDER_PATH}/${encodeURIComponent(orderId)}`;
}
