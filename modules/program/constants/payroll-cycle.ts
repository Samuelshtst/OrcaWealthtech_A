import type {
  PayrollBatchStatus,
  PayrollContributionStatus,
  PayrollCycleSimulationScenario,
  PayrollDisbursementStatus,
  PayrollReceiptConfirmationStatus,
  PayrollSettlementSimulationScenario,
} from '../types/payroll-cycle';

export const PAYROLL_CYCLE_PATH = '/payroll/siklus';
export const PAYROLL_SETTLEMENT_PATH = '/payroll/penyelesaian-dana';

export const PAYROLL_SANDBOX_ENVIRONMENT = 'sandbox' as const;
export const DEFAULT_SANDBOX_RDPU_NAV_IDR = 1525.4;

export const PAYROLL_AUDIT_ACTIONS = {
  cycleExecuted: 'payroll.cycle.executed',
  cycleValidated: 'payroll.cycle.validated',
  cycleDuplicatePrevented: 'payroll.cycle.duplicate_prevented',
  cycleAccessDenied: 'payroll.cycle.access_denied',
  settlementDisbursed: 'payroll.settlement.disbursed',
  settlementChecked: 'payroll.settlement.checked',
  settlementDiscrepancyHeld: 'payroll.settlement.discrepancy_held',
  settlementFailed: 'payroll.settlement.failed',
  settlementAccessDenied: 'payroll.settlement.access_denied',
} as const;

export const PAYROLL_BATCH_STATUS_LABELS: Record<PayrollBatchStatus, string> = {
  SCHEDULED: 'Terjadwal',
  PROCESSING: 'Memproses Siklus',
  COMPLETED: 'Selesai Terkonfirmasi',
  PARTIALLY_FAILED: 'Sebagian Perlu Periksa',
  FAILED: 'Gagal',
  NO_ELIGIBLE_INSTRUCTIONS: 'Tidak Ada Instruksi Aktif',
};

export const PAYROLL_CONTRIBUTION_STATUS_LABELS: Record<
  PayrollContributionStatus,
  string
> = {
  SCHEDULED: 'Terjadwal',
  PROCESSING: 'Memproses Siklus',
  CONTRIBUTION_CONFIRMED: 'Terkonfirmasi',
  FAILED: 'Gagal',
  NEEDS_REVIEW: 'Perlu Periksa',
  PENDING_SANDBOX_CONFIRMATION: 'Menunggu',
};

export const PAYROLL_SETTLEMENT_DISPLAY_LABELS: Record<
  'RECEIVED' | 'PROCESSING' | 'NEEDS_REVIEW' | 'FAILED' | 'PENDING_INQUIRY',
  string
> = {
  RECEIVED: 'Dana Diterima',
  PROCESSING: 'Diproses Mitra',
  NEEDS_REVIEW: 'Perlu Periksa',
  FAILED: 'Gagal',
  PENDING_INQUIRY: 'Menunggu Pemeriksaan',
};

export const PAYROLL_CYCLE_SCENARIO_OPTIONS: ReadonlyArray<{
  value: PayrollCycleSimulationScenario;
  label: string;
  description: string;
}> = [
  {
    value: 'normal',
    label: 'Simulasi Normal (Semua Terkonfirmasi)',
    description: 'Seluruh instruksi aktif cocok dan potongan simulasi terkonfirmasi.',
  },
  {
    value: 'mixed_demo',
    label: 'Simulasi Campuran (Terkonfirmasi + Anomali)',
    description:
      'Sebagian peserta terkonfirmasi dan sebagian menguji selisih nominal/menunggu/gagal.',
  },
  {
    value: 'amount_mismatch',
    label: 'Uji Selisih Nominal (UF32 D)',
    description: 'Nominal hasil sandbox berbeda dari instruksi sehingga ditandai Perlu Periksa.',
  },
  {
    value: 'sandbox_delayed',
    label: 'Uji Sandbox Tertunda (UF32 F)',
    description: 'Sandbox belum merespons sehingga berstatus Menunggu Konfirmasi.',
  },
  {
    value: 'sandbox_failed',
    label: 'Uji Pemotongan Gagal (UF32 E)',
    description: 'Sandbox mengembalikan kode gagal SBX-102 dan kontribusi tidak diteruskan.',
  },
];

export const PAYROLL_SETTLEMENT_SCENARIO_OPTIONS: ReadonlyArray<{
  value: PayrollSettlementSimulationScenario;
  label: string;
  description: string;
}> = [
  {
    value: 'settled',
    label: 'Simulasi Settlement Penuh (SETTLED)',
    description:
      'Dana dikonfirmasi diterima mitra, transaksi menjadi SETTLED, unit ditambahkan ke portofolio (PB-20), dan notifikasi (PB-24) dikirim.',
  },
  {
    value: 'processing',
    label: 'Uji Diproses Mitra / Tertunda (UF33 D)',
    description: 'Instruksi penyaluran dikirim namun masih menunggu konfirmasi akhir mitra.',
  },
  {
    value: 'amount_mismatch',
    label: 'Uji Selisih Nominal Konfirmasi (UF33 C)',
    description: 'Nominal konfirmasi mitra berbeda sehingga ditahan untuk pemeriksaan.',
  },
  {
    value: 'reference_mismatch',
    label: 'Uji Referensi Tidak Cocok (UF33 B)',
    description: 'Referensi konfirmasi mitra tidak cocok sehingga ditahan untuk pemeriksaan.',
  },
  {
    value: 'timeout',
    label: 'Uji Mitra Timeout (UF33 G)',
    description: 'Mitra belum merespons dalam batas waktu; status menjadi Menunggu Pemeriksaan.',
  },
  {
    value: 'failed',
    label: 'Uji Penyaluran Gagal (UF33 E)',
    description: 'Mitra mengembalikan gagal (SBX-310) dan dana tidak diteruskan ke investasi.',
  },
];

export const PAYROLL_VALIDATION_CHECK_LABELS = [
  { key: 'participantMatched', label: 'Peserta cocok' },
  { key: 'companyMatched', label: 'Perusahaan cocok' },
  { key: 'periodMatched', label: 'Periode cocok' },
  { key: 'instructionActive', label: 'Instruksi aktif' },
  { key: 'amountMatched', label: 'Nominal sesuai' },
] as const;

export const PAYROLL_SETTLEMENT_CHECK_LABELS = [
  { key: 'contributionValid', label: 'Kontribusi valid' },
  { key: 'referenceMatched', label: 'Referensi cocok' },
  { key: 'amountMatched', label: 'Nominal cocok' },
  { key: 'currencyMatched', label: 'Mata uang cocok' },
] as const;

export const PAYROLL_COPY = {
  // PB-32 microcopy (wf32 & mo32)
  cyclePageTitle: 'Siklus Payroll Simulasi',
  cyclePageSubtitle:
    'Agregasi instruksi investasi berkala aktif dan pemantauan kontribusi peserta per periode payroll.',
  cycleSandboxBanner:
    'Mode sandbox: data payroll simulasi, bukan pemotongan gaji nyata.',
  cycleFooterDisclaimer:
    'Terkonfirmasi hanya berarti potongan simulasi berhasil, bukan dana diterima mitra atau investasi berhasil. Anda hanya melihat peserta dalam cakupan perusahaan Anda.',
  cycleExecuteButton: 'Jalankan Siklus Payroll',
  cycleExecutingButton: 'Memproses siklus payroll simulasi...',
  cycleReloadButton: 'Muat Ulang',
  cycleRevalidateButton: 'Validasi Ulang',
  cycleToSettlementCta: 'Lanjut ke Penyelesaian Dana',
  cycleEmptyTitle: 'Belum ada batch siklus payroll pada periode ini',
  cycleEmptyDescription:
    'Pilih periode payroll lalu jalankan siklus simulasi untuk mengagregasi instruksi investasi berkala berstatus aktif milik peserta karyawan.',
  cycleNoInstructionsBanner:
    'Tidak ada instruksi aktif yang memenuhi syarat untuk periode ini, sehingga tidak ada kontribusi yang diproses.',
  cycleDuplicateBanner:
    'Kontribusi periode ini sudah tercatat dan tidak diproses ulang.',
  cycleConfirmedNote:
    'Kontribusi terkonfirmasi dan dapat diteruskan ke penyelesaian dana.',
  cyclePendingNote:
    'Menunggu hasil simulasi. Kontribusi belum dianggap berhasil.',
  cycleRejectedNote:
    'Kontribusi tidak dianggap berhasil dan tidak diteruskan ke penyelesaian dana.',

  // PB-33 microcopy (wf33 & mo33)
  settlementPageTitle: 'Penyelesaian Dana Payroll',
  settlementPageSubtitle:
    'Penyaluran kontribusi payroll terkonfirmasi ke mitra investasi, konfirmasi penerimaan dana, dan bukti penyelesaian batch.',
  settlementSandboxBanner:
    'Mode sandbox: status penyaluran simulasi, bukan bukti transfer dana riil.',
  settlementFooterDisclaimer:
    'Hanya dana berstatus diterima yang diteruskan ke pemrosesan investasi. Orca tidak menampung dana. Anda hanya melihat penyelesaian dana dalam cakupan perusahaan Anda.',
  settlementDisburseButton: 'Salurkan & Selesaikan Dana Batch',
  settlementDisbursingButton: 'Memproses penyaluran dana...',
  settlementCheckButton: 'Periksa Status',
  settlementCheckingButton: 'Memeriksa...',
  settlementEmptyTitle: 'Belum ada penyelesaian dana',
  settlementEmptyDescription:
    'Penyaluran dimulai setelah kontribusi payroll terkonfirmasi pada halaman Siklus Payroll.',
  settlementNotConfirmedBanner:
    'Kontribusi payroll belum terkonfirmasi, sehingga penyaluran dana belum dapat dimulai.',
  settlementDuplicateBanner:
    'Konfirmasi dari mitra ini sudah diterima dan hanya dihitung satu kali.',
  settlementReceivedNote:
    'Dana Diterima. Penyelesaian ini telah diteruskan ke pemrosesan investasi dan unit ditambahkan ke portofolio peserta.',
  settlementProcessingNote:
    'Diproses Mitra. Dana belum dianggap diterima sampai mitra mengonfirmasi penerimaan.',
  settlementTimeoutNote:
    'Menunggu Pemeriksaan. Mitra belum merespons; status belum final dan dana belum dianggap diterima.',
  settlementMismatchNote:
    'Penyelesaian ditahan untuk pemeriksaan dan tidak diteruskan sebagai dana selesai.',
  settlementFailedNote:
    'Penyaluran gagal. Dana tidak diteruskan ke pemrosesan investasi.',

  // Akses & error
  sessionExpired:
    'Sesi Anda telah berakhir. Silakan masuk kembali untuk mengakses pemrosesan payroll.',
  noPermission:
    'Akses fitur Siklus & Penyelesaian Dana Payroll terbatas untuk admin perusahaan atau petugas integrasi yang berwenang.',
  crossCompanyCycle:
    'Anda hanya dapat melihat peserta dalam cakupan perusahaan dan kewenangan Anda.',
  crossCompanySettlement:
    'Anda hanya dapat melihat penyelesaian dana dalam cakupan perusahaan Anda.',
  readOnlyScope:
    'Akses Anda bersifat hanya lihat (hris_sandbox_view). Eksekusi siklus atau penyaluran dana memerlukan izin kelola.',
  noConnectedSandbox:
    'Belum ada koneksi HRIS/Payroll Mode Sandbox yang terhubung. Hubungkan dan uji koneksi di halaman Integrasi terlebih dahulu.',
  serviceUnavailable:
    'Layanan pemrosesan payroll sedang mengalami kendala sementara. Silakan coba lagi beberapa saat lagi.',
} as const;

const INDONESIAN_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

export function getCurrentPayrollPeriodWib(now: Date = new Date()): string {
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const year = wib.getUTCFullYear();
  const month = String(wib.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function formatPayrollPeriodLabel(period: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(period.trim());
  if (!match) return period;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) return period;
  return `${INDONESIAN_MONTHS_SHORT[monthIndex]} ${year}`;
}

export function buildRecentPayrollPeriods(
  now: Date = new Date(),
  monthsBack: number = 5
): Array<{ value: string; label: string }> {
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const startYear = wib.getUTCFullYear();
  const startMonth = wib.getUTCMonth(); // 0-based
  const list: Array<{ value: string; label: string }> = [];

  for (let offset = 0; offset <= monthsBack; offset += 1) {
    const d = new Date(Date.UTC(startYear, startMonth - offset, 1));
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const value = `${y}-${m}`;
    list.push({ value, label: formatPayrollPeriodLabel(value) });
  }
  return list;
}

export function resolveSettlementDisplayCategory(
  disbursementStatus: PayrollDisbursementStatus,
  receiptStatus: PayrollReceiptConfirmationStatus
): 'RECEIVED' | 'PROCESSING' | 'NEEDS_REVIEW' | 'FAILED' | 'PENDING_INQUIRY' {
  if (receiptStatus === 'RECEIVED' && disbursementStatus === 'COMPLETED') {
    return 'RECEIVED';
  }
  if (receiptStatus === 'MISMATCH_HELD' || disbursementStatus === 'NEEDS_REVIEW') {
    return 'NEEDS_REVIEW';
  }
  if (receiptStatus === 'FAILED' || disbursementStatus === 'FAILED') {
    return 'FAILED';
  }
  if (disbursementStatus === 'PENDING_INQUIRY') {
    return 'PENDING_INQUIRY';
  }
  return 'PROCESSING';
}
