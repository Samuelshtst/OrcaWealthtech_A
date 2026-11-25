import { formatRupiah } from '@/shared/lib/format';
import { formatBpsToPercent, formatShortWibDate } from './rdpu-catalog';
import type {
  InstructionContributionType,
  InstructionHistoryActionType,
  InstructionLifecycleStatus,
  InstructionProcessingStatus,
  InstructionScheduleFrequency,
  OrcaStreamScheduleWindow,
} from '../types/orca-stream';

export const ORCA_STREAM_PATH = '/orca-stream';

export const ORCA_STREAM_DEFAULT_MIN_AMOUNT_IDR = 100_000;
export const ORCA_STREAM_DEFAULT_MAX_AMOUNT_IDR = 2_000_000;
export const ORCA_STREAM_DEFAULT_MIN_PERCENTAGE_BPS = 100; // 1%
export const ORCA_STREAM_DEFAULT_MAX_PERCENTAGE_BPS = 1_000; // 10%
export const ORCA_STREAM_DEFAULT_EXECUTION_DAY = 25;
export const ORCA_STREAM_DEFAULT_CUTOFF_LEAD_DAYS = 5;
export const ORCA_STREAM_SALARY_MAX_AGE_DAYS = 90;

export const ORCA_STREAM_AMOUNT_PRESETS: readonly number[] = [
  100_000,
  250_000,
  500_000,
  1_000_000,
] as const;

export const ORCA_STREAM_PERCENTAGE_PRESETS_BPS: readonly number[] = [
  200, // 2%
  500, // 5%
  800, // 8%
  1_000, // 10%
] as const;

export const ORCA_STREAM_AUDIT_ACTIONS = {
  created: 'investment.instruction.created',
  updated: 'investment.instruction.updated',
  paused: 'investment.instruction.paused',
  resumed: 'investment.instruction.resumed',
  canceled: 'investment.instruction.canceled',
} as const;

export const ORCA_STREAM_CONTRIBUTION_LABELS: Record<InstructionContributionType, string> = {
  NOMINAL: 'Nominal Tetap',
  PERSENTASE: 'Persentase Gaji',
};

export const ORCA_STREAM_FREQUENCY_LABELS: Record<InstructionScheduleFrequency, string> = {
  MONTHLY: 'Setiap bulan',
  BIWEEKLY: 'Setiap dua minggu',
};

export const ORCA_STREAM_STATUS_META: Record<
  InstructionLifecycleStatus,
  { label: string; tone: 'success' | 'warning' | 'error' }
> = {
  ACTIVE: { label: 'Aktif', tone: 'success' },
  PAUSED: { label: 'Dijeda', tone: 'warning' },
  CANCELED: { label: 'Dibatalkan', tone: 'error' },
};

export const ORCA_STREAM_PROCESSING_STATUS_META: Record<
  InstructionProcessingStatus,
  { label: string; tone: 'success' | 'warning' | 'info' | 'error' }
> = {
  PENDING_PROCESSING: { label: 'Menunggu Diproses', tone: 'warning' },
  UNCONFIRMED_INTEGRATION: { label: 'Belum Terkonfirmasi', tone: 'warning' },
  SUBMITTED_SANDBOX: { label: 'Terkirim (Sandbox)', tone: 'info' },
  CONFIRMED: { label: 'Terkonfirmasi', tone: 'success' },
  FAILED: { label: 'Gagal Diproses', tone: 'error' },
};

export const ORCA_STREAM_HISTORY_ACTION_LABELS: Record<InstructionHistoryActionType, string> = {
  CREATED: 'Instruksi Dibuat',
  UPDATED: 'Instruksi Diubah',
  PAUSED: 'Instruksi Dijeda',
  RESUMED: 'Instruksi Diaktifkan Kembali',
  CANCELED: 'Instruksi Dibatalkan',
};

/** Microcopy Bahasa Indonesia baku selaras wf.17 & mo.17. */
export const ORCA_STREAM_COPY = {
  breadcrumb: 'Orca Stream › Atur Investasi Berkala',
  pageTitle: 'Atur Investasi Berkala',
  pageSubtitle:
    'Atur nominal atau persentase kontribusi, pilih produk RDPU, lalu tentukan jadwal investasi berkala Anda.',
  loadingText: 'Memeriksa persetujuan dan aturan program Anda...',

  section1Title: '1. Metode Kontribusi',
  section2Title: '2. Produk RDPU',
  section3Title: '3. Jadwal Kontribusi',
  summaryTitle: 'Ringkasan Instruksi',

  nominalLabel: 'Nilai Kontribusi',
  percentageLabel: 'Persentase dari Gaji',
  selectProductPlaceholder: 'Pilih produk RDPU',
  reviewButton: 'Tinjau Instruksi',
  confirmSaveButton: 'Konfirmasi & Simpan',
  savingButton: 'Menyimpan Instruksi...',
  editSettingButton: 'Ubah Pengaturan',
  cancelButton: 'Batal',
  backToDashboardButton: 'Kembali ke Dashboard',

  roleSeparationNote:
    'Instruksi disimpan sebagai konfigurasi. Pemotongan gaji dan investasi diproses pihak berwenang.',

  // Empty & State Messages (persis wf.17 & mo.17)
  emptyProductsMessage: 'Belum ada produk yang dapat dipilih untuk program Anda.',
  emptyProductsButton: 'Lihat Informasi Produk',

  af01Title: 'Sesi Anda Berakhir',
  af01Message: 'Sesi Anda telah berakhir atau akun tidak aktif. Silakan masuk kembali.',
  af01Button: 'Masuk ke Akun',

  af02Banner:
    'Keanggotaan atau program Anda belum aktif, sehingga instruksi belum dapat dibuat.',
  af02RoleAdminDetail:
    'Admin perusahaan tidak dapat mengatur kontribusi atau membuat instruksi atas nama karyawan. Gunakan akun karyawan peserta program.',
  af02RoleIndividualDetail:
    'Fitur Orca Stream (investasi berkala via payroll) hanya tersedia untuk karyawan peserta program perusahaan mitra.',

  af03Banner: 'Anda perlu memberikan persetujuan program terlebih dahulu.',
  af03Button: 'Beri Persetujuan',

  af04ModalTitle: 'Persetujuan Tidak Berlaku',
  af04ModalBody:
    'Persetujuan Anda telah dicabut atau kedaluwarsa. Instruksi tidak disimpan.',

  af05ProductError:
    'Produk RDPU belum tersedia untuk program ini, jadi belum dapat dipilih.',
  af06MethodHint: 'Hanya metode kontribusi yang diizinkan program Anda yang ditampilkan.',

  af09ModalTitle: 'Batalkan Pengaturan?',
  af09ModalBody: 'Batalkan pengaturan? Instruksi baru tidak akan disimpan.',
  af09ConfirmButton: 'Ya, Batalkan',
  af09StayButton: 'Lanjutkan Mengisi',

  ef01Banner:
    'Data gaji belum tersedia atau belum terbaru. Gunakan nominal tetap atau hubungi HR Anda.',
  ef01SwitchButton: 'Gunakan Nominal Tetap',

  ef02Banner:
    'Instruksi belum tersimpan karena gangguan sistem. Silakan coba lagi.',
  ef02RetryButton: 'Coba Lagi',

  ef03ModalTitle: 'Aturan Program Berubah',
  ef03ModalBody:
    'Aturan program atau produk berubah. Mohon tinjau ulang pengaturan Anda.',
  ef03ActionButton: 'Tinjau Ulang',

  ef04ResultTitle: 'Instruksi Tersimpan, Belum Diproses',
  ef04ResultBody:
    'Instruksi tersimpan, belum diproses. Pemotongan gaji belum terkonfirmasi.',

  ef05SubmittingHint:
    'Permintaan Anda sedang diproses. Mohon tidak menekan tombol berulang kali.',

  successTitle: 'Instruksi Tersimpan',
  savedListHeading: 'Daftar Instruksi Orca Stream Anda',
  savedListEmpty:
    'Belum ada instruksi investasi berkala yang tersimpan pada akun Anda. Lengkapi formulir di atas untuk membuat instruksi pertama.',
  historyHeading: 'Riwayat Perubahan Instruksi',
} as const;

export function formatBpsCompactPercent(bps: number): string {
  const pct = bps / 100;
  if (Number.isInteger(pct)) {
    return `${pct}%`;
  }
  return formatBpsToPercent(bps);
}

export function formatOrcaStreamContribution(
  type: InstructionContributionType,
  amountIdr: number | null,
  percentageBps: number | null
): string {
  if (type === 'NOMINAL' && amountIdr !== null) {
    return formatRupiah(amountIdr);
  }
  if (type === 'PERSENTASE' && percentageBps !== null) {
    return `${formatBpsCompactPercent(percentageBps)} dari gaji`;
  }
  return '—';
}

export function formatNominalBoundsError(minIdr: number, maxIdr: number): string {
  return `Nilai di luar batas. Masukkan antara ${formatRupiah(minIdr)} dan ${formatRupiah(maxIdr)}.`;
}

export function formatPercentageBoundsError(minBps: number, maxBps: number): string {
  return `Nilai di luar batas. Masukkan antara ${formatBpsCompactPercent(minBps)} dan ${formatBpsCompactPercent(maxBps)}.`;
}

export function formatCutoffExceededMessage(nextEffectiveDateIso: string): string {
  return `Jadwal melewati batas pengajuan. Gunakan tanggal efektif berikutnya: ${formatShortWibDate(nextEffectiveDateIso)}.`;
}

export function formatInstructionSavedMessage(referenceCode: string): string {
  return `Instruksi tersimpan dengan referensi ${referenceCode}. Status: Menunggu Diproses.`;
}

function clampDayOfMonth(year: number, monthIndexZeroBased: number, day: number): number {
  const lastDay = new Date(Date.UTC(year, monthIndexZeroBased + 1, 0)).getUTCDate();
  return Math.max(1, Math.min(day, lastDay));
}

function makeWibDateIso(year: number, monthIndexZeroBased: number, day: number): string {
  const clamped = clampDayOfMonth(year, monthIndexZeroBased, day);
  // 00:00:00 WIB = 17:00:00 UTC hari sebelumnya; gunakan 02:00 UTC (09:00 WIB) agar tanggal WIB stabil.
  return new Date(Date.UTC(year, monthIndexZeroBased, clamped, 2, 0, 0, 0)).toISOString();
}

function subtractDaysFromWibDate(dateIso: string, leadDays: number): string {
  const base = new Date(dateIso);
  base.setUTCDate(base.getUTCDate() - Math.max(1, leadDays));
  return base.toISOString();
}

function getWibCalendarDayKey(date: Date): number {
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return wib.getUTCFullYear() * 10_000 + (wib.getUTCMonth() + 1) * 100 + wib.getUTCDate();
}

/**
 * Menghitung jadwal tanggal efektif & batas pengajuan (payroll cut-off) secara deterministik dalam WIB.
 * - MONTHLY: mengikuti `payrollExecutionDay` (default tanggal 25) dan cut-off `H-payrollCutoffLeadDays` (default H-5 = tanggal 20).
 * - BIWEEKLY: siklus tanggal 10 dan tanggal 25 setiap bulan dengan cut-off `H-payrollCutoffLeadDays`.
 */
export function computeOrcaStreamScheduleWindows(
  executionDay: number = ORCA_STREAM_DEFAULT_EXECUTION_DAY,
  cutoffLeadDays: number = ORCA_STREAM_DEFAULT_CUTOFF_LEAD_DAYS,
  now: Date = new Date()
): Record<InstructionScheduleFrequency, OrcaStreamScheduleWindow> {
  const wibNow = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const year = wibNow.getUTCFullYear();
  const month = wibNow.getUTCMonth();
  const todayKey = getWibCalendarDayKey(now);

  // 1. MONTHLY
  const currentMonthExecIso = makeWibDateIso(year, month, executionDay);
  const currentMonthCutoffIso = subtractDaysFromWibDate(currentMonthExecIso, cutoffLeadDays);
  const nextMonthExecIso = makeWibDateIso(year, month + 1, executionDay);
  const nextMonthCutoffIso = subtractDaysFromWibDate(nextMonthExecIso, cutoffLeadDays);
  const followingMonthExecIso = makeWibDateIso(year, month + 2, executionDay);
  const followingMonthCutoffIso = subtractDaysFromWibDate(followingMonthExecIso, cutoffLeadDays);

  const isMonthlyCurrentPastCutoff = todayKey > getWibCalendarDayKey(new Date(currentMonthCutoffIso));

  const monthlyWindow: OrcaStreamScheduleWindow = isMonthlyCurrentPastCutoff
    ? {
        frequency: 'MONTHLY',
        scheduleDayOfMonth: executionDay,
        effectiveDateIso: nextMonthExecIso,
        cutoffDateIso: nextMonthCutoffIso,
        nextPeriodEffectiveDateIso: followingMonthExecIso,
        nextPeriodCutoffDateIso: followingMonthCutoffIso,
        isCurrentPeriodPastCutoff: true,
      }
    : {
        frequency: 'MONTHLY',
        scheduleDayOfMonth: executionDay,
        effectiveDateIso: currentMonthExecIso,
        cutoffDateIso: currentMonthCutoffIso,
        nextPeriodEffectiveDateIso: nextMonthExecIso,
        nextPeriodCutoffDateIso: nextMonthCutoffIso,
        isCurrentPeriodPastCutoff: false,
      };

  // 2. BIWEEKLY (tanggal 10 dan executionDay setiap bulan)
  const firstHalfDay = Math.min(10, Math.max(5, executionDay - 14));
  const biweeklyCandidates = [
    makeWibDateIso(year, month, firstHalfDay),
    makeWibDateIso(year, month, executionDay),
    makeWibDateIso(year, month + 1, firstHalfDay),
    makeWibDateIso(year, month + 1, executionDay),
    makeWibDateIso(year, month + 2, firstHalfDay),
  ];

  const openIndex = biweeklyCandidates.findIndex((execIso) => {
    const cutoffIso = subtractDaysFromWibDate(execIso, cutoffLeadDays);
    return todayKey <= getWibCalendarDayKey(new Date(cutoffIso));
  });

  const resolvedIdx = openIndex >= 0 ? openIndex : biweeklyCandidates.length - 2;
  const biweeklyExecIso = biweeklyCandidates[resolvedIdx];
  const biweeklyCutoffIso = subtractDaysFromWibDate(biweeklyExecIso, cutoffLeadDays);
  const biweeklyNextExecIso =
    biweeklyCandidates[Math.min(resolvedIdx + 1, biweeklyCandidates.length - 1)];
  const biweeklyNextCutoffIso = subtractDaysFromWibDate(biweeklyNextExecIso, cutoffLeadDays);

  const biweeklyWindow: OrcaStreamScheduleWindow = {
    frequency: 'BIWEEKLY',
    scheduleDayOfMonth: new Date(
      new Date(biweeklyExecIso).getTime() + 7 * 60 * 60 * 1000
    ).getUTCDate(),
    effectiveDateIso: biweeklyExecIso,
    cutoffDateIso: biweeklyCutoffIso,
    nextPeriodEffectiveDateIso: biweeklyNextExecIso,
    nextPeriodCutoffDateIso: biweeklyNextCutoffIso,
    isCurrentPeriodPastCutoff: resolvedIdx > 0,
  };

  return {
    MONTHLY: monthlyWindow,
    BIWEEKLY: biweeklyWindow,
  };
}
