import type { OrderProcessingBadgeKey } from '../types/order-processing';

export const PB31_AUDIT_ACTIONS = {
  submitted: 'payment.order.submitted_to_partner',
  processing: 'payment.order.partner_processing',
  settled: 'payment.order.settled',
  rejected: 'payment.order.partner_rejected',
  timeout: 'payment.order.partner_timeout',
  invalidAllocation: 'payment.order.invalid_allocation',
  accessDenied: 'payment.order.access_denied',
} as const;

export const ORDER_PROCESSING_STEPS: ReadonlyArray<{ title: string; description: string }> = [
  {
    title: 'Dana terkonfirmasi',
    description: 'Pembayaran atau dana payroll sudah diterima',
  },
  {
    title: 'Diteruskan ke mitra',
    description: 'Instruksi dikirim ke mitra investasi',
  },
  {
    title: 'Diproses mitra',
    description: 'Mitra memproses pesanan Anda',
  },
  {
    title: 'Alokasi unit',
    description: 'Unit dan NAB dikonfirmasi mitra',
  },
];

export const ORDER_PROCESSING_BADGE_META: Record<
  OrderProcessingBadgeKey,
  { label: string; variant: 'success' | 'warning' | 'error' | 'info' | 'muted' }
> = {
  waiting_payment: { label: 'Menunggu Pembayaran', variant: 'warning' },
  waiting_payroll_settlement: { label: 'Menunggu Penyelesaian Dana', variant: 'warning' },
  held: { label: 'Pemrosesan Ditahan', variant: 'warning' },
  accepted: { label: 'Diterima Mitra', variant: 'info' },
  processing: { label: 'Diproses Mitra', variant: 'info' },
  rejected: { label: 'Ditolak Mitra', variant: 'error' },
  unconfirmed: { label: 'Belum Terkonfirmasi', variant: 'warning' },
  invalid_allocation: { label: 'Alokasi Belum Valid', variant: 'warning' },
  confirmed: { label: 'Investasi Terkonfirmasi', variant: 'success' },
};

export const PB31_COPY = {
  pageTitle: 'Status Pemrosesan Investasi',
  simulationBanner: 'Mode simulasi: respons mitra bukan transaksi investasi riil.',
  emptyTitle: 'Belum ada pesanan yang diproses',
  emptyDescription: 'Pesanan muncul di sini setelah Anda membuat pesanan pembelian atau penyelesaian payroll.',
  forbiddenTitle: 'Akses ditolak',
  forbiddenDescription: 'Anda tidak memiliki akses ke transaksi atau portofolio ini.',
  adminAggregateTitle: 'Hanya metrik agregat',
  adminAggregateDescription:
    'Anda hanya dapat melihat metrik agregat perusahaan, bukan portofolio atau detail pesanan individu.',
  notAllocatedText: 'Belum ada alokasi dari mitra. Unit belum ditambahkan ke portofolio.',
  allocationRuleNote: 'Investasi berhasil setelah mitra mengonfirmasi alokasi unit.',
  dashboardNote: 'Ringkasan hanya memuat investasi yang sudah terkonfirmasi.',
  nonGuaranteeDisclaimer: 'Orca perantara teknologi dan tidak menjamin hasil investasi.',
} as const;
