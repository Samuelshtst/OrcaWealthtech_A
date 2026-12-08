import type { RedemptionBadgeKey } from '../types/redemption';

export const MIN_REDEMPTION_UNITS = 10;

export const SONAR_REDEMPTION_VERSION = 'v1.0-redemption';

/**
 * 3 pertanyaan refleksi wajib Orca Sonar sesuai us34 AC-3 & wf34 (non-blocking).
 */
export const SONAR_REDEMPTION_QUESTIONS: ReadonlyArray<{ key: string; text: string }> = [
  {
    key: 'redemption_goal_alignment',
    text: 'Apakah keputusan menjual ini sudah sesuai dengan tujuan investasi Anda?',
  },
  {
    key: 'redemption_condition_considered',
    text: 'Apakah Anda sudah mempertimbangkan kondisi investasi sebelum memutuskan untuk menjual?',
  },
  {
    key: 'redemption_not_panic_driven',
    text: 'Apakah keputusan menjual ini sudah dipertimbangkan dan bukan semata-mata karena panik atau takut mengalami kerugian?',
  },
];

export const PB34_AUDIT_ACTIONS = {
  created: 'payment.redemption.created',
  processing: 'payment.redemption.processing',
  settledDisbursed: 'payment.redemption.settled_disbursed',
  rejected: 'payment.redemption.rejected',
  mismatchReview: 'payment.redemption.mismatch_review',
  timeout: 'payment.redemption.timeout',
  accessDenied: 'payment.redemption.access_denied',
} as const;

export const REDEMPTION_STEPS: ReadonlyArray<string> = [
  'Diajukan',
  'Diteruskan ke mitra',
  'Diproses mitra',
  'Pencairan dikonfirmasi',
];

export const REDEMPTION_BADGE_META: Record<
  RedemptionBadgeKey,
  { label: string; variant: 'success' | 'warning' | 'error' | 'info' | 'muted' }
> = {
  submitted: { label: 'Diajukan ke Mitra', variant: 'info' },
  processing: { label: 'Diproses Mitra', variant: 'info' },
  settled_disbursed: { label: 'Pencairan Terkonfirmasi', variant: 'success' },
  rejected: { label: 'Ditolak Mitra', variant: 'error' },
  needs_review: { label: 'Perlu Pemeriksaan', variant: 'warning' },
  pending_inquiry: { label: 'Menunggu Pemeriksaan', variant: 'warning' },
};

export const PB34_COPY = {
  pageTitle: 'Penjualan Kembali',
  statusPageTitle: 'Status Penjualan Kembali',
  pageSubtitle:
    'Pilih jumlah unit atau nominal yang ingin dijual kembali. Nilai indikatif mengikuti data mitra.',
  simulationBanner: 'Mode simulasi: respons mitra bukan transaksi penjualan riil.',
  nonCustodialDisclaimer:
    'Pencairan mengikuti mitra. Orca tidak menampung dana atau menjamin nilai/waktu pencairan.',
  emptyUnitsTitle: 'Belum ada unit yang dapat dijual kembali',
  emptyUnitsDescription:
    'Keterangan dari mitra: unit tersedia 0. Selesaikan pembelian dan settlement produk RDPU terlebih dahulu.',
  bankMissingBanner:
    'Anda belum memiliki rekening bank utama terverifikasi. Daftarkan dan verifikasi rekening terlebih dahulu.',
  bankMismatchBanner:
    'Nama pemilik rekening tidak sesuai identitas Anda, jadi tidak dapat dipakai untuk pencairan. Selesaikan verifikasi rekening.',
  sonarIncompleteError: 'Jawab ketiga pertanyaan refleksi terlebih dahulu untuk melanjutkan.',
  sonarNoAnswerReminder:
    'Pertimbangkan kembali keputusan Anda. Anda tetap dapat melanjutkan penjualan setelah membaca pengingat ini.',
  snapshotBoundNote: 'Tidak berubah otomatis jika rekening utama diganti.',
  payoutPendingNote:
    'Dana belum dianggap diterima sampai mitra mengonfirmasi pencairan. Rekening tujuan tidak berubah otomatis.',
  primaryChangedBanner:
    'Rekening utama Anda berubah, tetapi permintaan ini tetap memakai rekening tujuan yang terikat sebelumnya.',
} as const;
