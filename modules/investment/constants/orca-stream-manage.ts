import { formatRupiah } from '@/shared/lib/format';
import {
  formatBpsCompactPercent,
  ORCA_STREAM_DEFAULT_CUTOFF_LEAD_DAYS,
  ORCA_STREAM_DEFAULT_EXECUTION_DAY,
  ORCA_STREAM_PATH,
} from './orca-stream';
import type { InstructionScheduleFrequency } from '../types/orca-stream';
import type {
  CancelReasonCategory,
  OrcaStreamManageCutoffSchedule,
  PauseReasonCategory,
} from '../types/orca-stream-manage';

export const ORCA_STREAM_INSTRUCTION_BASE_PATH = `${ORCA_STREAM_PATH}/instruksi`;

export function buildOrcaStreamManagePath(instructionId: string): string {
  return `${ORCA_STREAM_INSTRUCTION_BASE_PATH}/${encodeURIComponent(instructionId)}`;
}

export const ORCA_STREAM_SCHEDULE_DAYS: readonly number[] = Array.from(
  { length: 28 },
  (_, index) => index + 1
);

export const PAUSE_REASON_OPTIONS: ReadonlyArray<{
  value: PauseReasonCategory;
  label: string;
}> = [
  { value: 'kebutuhan_sementara', label: 'Kebutuhan dana sementara bulan ini' },
  { value: 'penyesuaian_anggaran', label: 'Penyesuaian anggaran rutin pribadi' },
  { value: 'evaluasi_produk', label: 'Ingin meninjau ulang pilihan produk / nominal' },
  { value: 'lainnya', label: 'Alasan lainnya' },
];

export const CANCEL_REASON_OPTIONS: ReadonlyArray<{
  value: CancelReasonCategory;
  label: string;
}> = [
  { value: 'tidak_melanjutkan', label: 'Tidak ingin melanjutkan instruksi ini' },
  { value: 'beralih_instrumen', label: 'Ingin membuat instruksi baru dengan produk berbeda' },
  { value: 'perubahan_keuangan', label: 'Perubahan rencana keuangan jangka panjang' },
  { value: 'lainnya', label: 'Alasan lainnya' },
];

export const PAUSE_REASON_LABELS: Record<PauseReasonCategory, string> = {
  kebutuhan_sementara: 'Kebutuhan dana sementara bulan ini',
  penyesuaian_anggaran: 'Penyesuaian anggaran rutin pribadi',
  evaluasi_produk: 'Ingin meninjau ulang pilihan produk / nominal',
  lainnya: 'Alasan lainnya',
};

export const CANCEL_REASON_LABELS: Record<CancelReasonCategory, string> = {
  tidak_melanjutkan: 'Tidak ingin melanjutkan instruksi ini',
  beralih_instrumen: 'Ingin membuat instruksi baru dengan produk berbeda',
  perubahan_keuangan: 'Perubahan rencana keuangan jangka panjang',
  lainnya: 'Alasan lainnya',
};

export const REQUEST_STATUS_LABELS: Record<
  'SUBMITTED' | 'PENDING_CONFIRMATION' | 'CONFIRMED' | 'REJECTED' | 'FAILED',
  { label: string; tone: 'info' | 'warning' | 'success' | 'error' }
> = {
  SUBMITTED: { label: 'Diajukan', tone: 'info' },
  PENDING_CONFIRMATION: { label: 'Menunggu Verifikasi', tone: 'warning' },
  CONFIRMED: { label: 'Terkonfirmasi', tone: 'success' },
  REJECTED: { label: 'Ditolak', tone: 'error' },
  FAILED: { label: 'Gagal', tone: 'error' },
};

/** Microcopy Bahasa Indonesia baku (sapaan "Anda") selaras wf18 & mo18. */
export const ORCA_STREAM_MANAGE_COPY = {
  pageTitle: 'Kelola Instruksi Investasi',
  currentCardTitle: 'Instruksi Saat Ini',
  editCardTitle: 'Ubah Instruksi',
  summaryCardTitle: 'Ringkasan Perubahan',
  historySectionTitle: 'Riwayat Perubahan Instruksi',
  loadingText: 'Memuat instruksi Anda...',

  backToStreamLabel: 'Orca Stream',
  editButtonLabel: 'Ubah Instruksi',
  pauseButtonLabel: 'Nonaktifkan Sementara',
  resumeButtonLabel: 'Aktifkan Kembali',
  cancelPermanentButtonLabel: 'Batalkan Permanen',
  saveChangesButtonLabel: 'Simpan Perubahan',
  cancelEditButtonLabel: 'Batalkan',
  viewHistoryButtonLabel: 'Lihat Status Proses',
  savingButtonLabel: 'Memproses...',
  submittingHint: 'Mohon tunggu, jangan kirim ulang.',

  reviewHelperText: 'Periksa kembali perubahan Anda sebelum disimpan.',
  roleSeparationNote:
    'Perubahan dan penonaktifan disimpan sebagai instruksi konfigurasi. Pemotongan gaji serta eksekusi investasi tetap diproses oleh pihak berwenang.',

  // State & Validasi SA (persis wf18 & mo18)
  af01Title: 'Sesi Anda Berakhir',
  af01Message: 'Sesi Anda telah berakhir. Silakan masuk kembali untuk melanjutkan.',
  af01Button: 'Masuk ke Akun',

  af02Title: 'Akses Ditolak',
  af02Message: 'Anda tidak memiliki akses ke instruksi ini.',
  af02RoleDetail:
    'Hanya karyawan pemilik instruksi yang dapat melihat, mengubah, menonaktifkan, atau membatalkan instruksi investasi berkala.',
  af02Button: 'Kembali ke Orca Stream',

  notFoundTitle: 'Instruksi Tidak Ditemukan',
  notFoundMessage: 'Instruksi investasi yang Anda cari tidak ditemukan atau belum tersedia.',

  af03ProcessingBanner: 'Instruksi ini sedang diproses dan tidak dapat diubah saat ini.',
  af03CanceledBanner:
    'Instruksi ini telah dibatalkan secara permanen dan tidak dapat diubah atau diaktifkan kembali. Buat instruksi baru di Orca Stream bila Anda ingin memulai lagi.',
  pausedEditNotice:
    'Instruksi sedang dinonaktifkan sementara. Aktifkan kembali terlebih dahulu untuk mengubah nominal, persentase, atau jadwal.',

  af05CutoffBanner:
    'Batas pengajuan periode ini sudah lewat. Perubahan Anda berlaku mulai periode berikutnya.',

  af06ModalTitle: 'Batalkan perubahan?',
  af06ModalBody: 'Data yang Anda isi tidak akan disimpan.',
  af06ConfirmButton: 'Ya, Batalkan',
  af06StayButton: 'Lanjutkan Mengubah',

  af07ConsentBanner:
    'Persetujuan program Anda tidak berlaku, sehingga perubahan belum dapat diproses.',

  ef01LoadBanner: 'Status terbaru belum dapat dimuat. Coba Lagi.',
  ef02SaveBanner: 'Permintaan belum tersimpan. Instruksi Anda sebelumnya tetap berlaku.',
  ef03UnconfirmedBanner:
    'Menunggu Verifikasi dari sistem pemroses. Kami belum dapat memastikan perubahan Anda berlaku.',
  ef05ModalTitle: 'Periode berlaku berubah',
  ef05ModalBody:
    'Periode berlaku berubah. Silakan tinjau ringkasan terbaru lalu konfirmasi kembali.',
  ef05ConfirmButton: 'Konfirmasi Ulang',
  ef05CloseButton: 'Tutup',

  ef06ImpactNotice:
    'Penonaktifan hanya menghentikan periode mendatang. Proses yang sudah berjalan tidak dibatalkan.',

  pauseModalTitle: 'Nonaktifkan sementara instruksi?',
  pauseConfirmButton: 'Ya, Nonaktifkan',
  pauseConfirmCheckbox:
    'Saya memahami penonaktifan ini hanya menghentikan periode mendatang dan tidak membatalkan proses yang sudah berjalan.',

  resumeModalTitle: 'Aktifkan kembali instruksi investasi?',
  resumeModalBody:
    'Instruksi Anda akan kembali dijadwalkan untuk periode payroll berikutnya sesuai batas pengajuan yang berlaku.',
  resumeConfirmButton: 'Ya, Aktifkan Kembali',

  cancelModalTitle: 'Batalkan instruksi secara permanen?',
  cancelImpactNotice:
    'Pembatalan permanen tidak dapat dibatalkan kembali. Untuk berinvestasi berkala lagi nanti, Anda perlu membuat instruksi baru di Orca Stream. Proses periode yang sudah berjalan tidak ikut dibatalkan.',
  cancelConfirmButton: 'Ya, Batalkan Permanen',
  cancelConfirmCheckbox:
    'Saya memahami pembatalan ini bersifat permanen dan tidak membatalkan transaksi yang sudah masuk tahap pemrosesan.',

  ac5FailedBanner: 'Perubahan belum berhasil. Silakan coba lagi.',
} as const;

export function formatManageNominalBoundsError(minIdr: number, maxIdr: number): string {
  return `Nominal harus antara ${formatRupiah(minIdr)} dan ${formatRupiah(maxIdr)}. Instruksi lama Anda tetap berlaku.`;
}

export function formatManagePercentageBoundsError(minBps: number, maxBps: number): string {
  return `Persentase harus antara ${formatBpsCompactPercent(minBps)} dan ${formatBpsCompactPercent(maxBps)}. Instruksi lama Anda tetap berlaku.`;
}

export function formatUpdateSuccessMessage(version: number): string {
  return `Perubahan berhasil disimpan. Versi ${version} kini tercatat di riwayat.`;
}

export function formatPauseSuccessMessage(effectivePeriodLabel: string): string {
  return `Permintaan penonaktifan diterima. Instruksi berhenti mulai ${effectivePeriodLabel}.`;
}

export function formatResumeSuccessMessage(effectivePeriodLabel: string): string {
  return `Instruksi berhasil diaktifkan kembali mulai ${effectivePeriodLabel}.`;
}

export function formatCancelSuccessMessage(effectivePeriodLabel: string): string {
  return `Instruksi telah dibatalkan permanen mulai ${effectivePeriodLabel}.`;
}

export function formatWibPeriodLabel(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Periode berikutnya';
  const monthYear = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date);
  return `Periode ${monthYear}`;
}

function clampDayOfMonth(year: number, monthIndexZeroBased: number, day: number): number {
  const lastDay = new Date(Date.UTC(year, monthIndexZeroBased + 1, 0)).getUTCDate();
  return Math.max(1, Math.min(day, lastDay));
}

function makeWibDateIso(year: number, monthIndexZeroBased: number, day: number): string {
  const clamped = clampDayOfMonth(year, monthIndexZeroBased, day);
  return new Date(Date.UTC(year, monthIndexZeroBased, clamped, 2, 0, 0, 0)).toISOString();
}

function subtractDaysFromWibDate(dateIso: string, leadDays: number): string {
  const base = new Date(dateIso);
  base.setUTCDate(base.getUTCDate() - Math.max(1, leadDays));
  return base.toISOString();
}

export function getManageWibCalendarDayKey(date: Date): number {
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return wib.getUTCFullYear() * 10_000 + (wib.getUTCMonth() + 1) * 100 + wib.getUTCDate();
}

/**
 * Menghitung periode efektif & batas pengajuan (payroll cut-off) untuk aksi PB-18
 * berdasarkan frekuensi dan tanggal potongan pilihan karyawan (1–28) serta lead days program.
 * - Jika cut-off periode berjalan belum terlewati: efektif pada periode berjalan.
 * - Jika cut-off periode berjalan sudah terlewati (AF-05): otomatis dijadwalkan untuk periode berikutnya.
 */
export function computeManageCutoffSchedule(
  frequency: InstructionScheduleFrequency,
  scheduleDayOfMonth: number = ORCA_STREAM_DEFAULT_EXECUTION_DAY,
  cutoffLeadDays: number = ORCA_STREAM_DEFAULT_CUTOFF_LEAD_DAYS,
  now: Date = new Date()
): OrcaStreamManageCutoffSchedule {
  const safeDay = Math.max(1, Math.min(28, Math.trunc(scheduleDayOfMonth)));
  const wibNow = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const year = wibNow.getUTCFullYear();
  const month = wibNow.getUTCMonth();
  const todayKey = getManageWibCalendarDayKey(now);

  if (frequency === 'MONTHLY') {
    const currentExecIso = makeWibDateIso(year, month, safeDay);
    const currentCutoffIso = subtractDaysFromWibDate(currentExecIso, cutoffLeadDays);
    const nextExecIso = makeWibDateIso(year, month + 1, safeDay);
    const nextCutoffIso = subtractDaysFromWibDate(nextExecIso, cutoffLeadDays);
    const followingExecIso = makeWibDateIso(year, month + 2, safeDay);

    const isPastCutoff = todayKey > getManageWibCalendarDayKey(new Date(currentCutoffIso));
    const effectiveDateIso = isPastCutoff ? nextExecIso : currentExecIso;
    const cutoffDateIso = isPastCutoff ? nextCutoffIso : currentCutoffIso;
    const nextExecutionDateIso = isPastCutoff ? followingExecIso : nextExecIso;

    return {
      frequency,
      scheduleDayOfMonth: safeDay,
      currentPeriodEffectiveDateIso: currentExecIso,
      currentPeriodCutoffDateIso: currentCutoffIso,
      effectiveDateIso,
      cutoffDateIso,
      nextExecutionDateIso,
      isCurrentPeriodPastCutoff: isPastCutoff,
      effectivePeriodLabel: formatWibPeriodLabel(effectiveDateIso),
      impactDescription: isPastCutoff
        ? 'Karena batas pengajuan periode ini sudah lewat, perubahan berlaku pada periode berikutnya.'
        : 'Perubahan berlaku pada periode berjalan sebelum batas pengajuan.',
    };
  }

  // BIWEEKLY: dua siklus per bulan (tanggal pertama ~ safeDay - 14 / min 1, dan tanggal kedua safeDay)
  const firstHalfDay = safeDay > 14 ? safeDay - 14 : Math.max(1, safeDay);
  const secondHalfDay = safeDay > 14 ? safeDay : Math.min(28, safeDay + 14);

  const candidates = [
    makeWibDateIso(year, month, firstHalfDay),
    makeWibDateIso(year, month, secondHalfDay),
    makeWibDateIso(year, month + 1, firstHalfDay),
    makeWibDateIso(year, month + 1, secondHalfDay),
    makeWibDateIso(year, month + 2, firstHalfDay),
  ];

  const currentExecIso = candidates[0];
  const currentCutoffIso = subtractDaysFromWibDate(currentExecIso, cutoffLeadDays);

  const openIndex = candidates.findIndex((execIso) => {
    const cutIso = subtractDaysFromWibDate(execIso, cutoffLeadDays);
    return todayKey <= getManageWibCalendarDayKey(new Date(cutIso));
  });

  const resolvedIdx = openIndex >= 0 ? openIndex : candidates.length - 2;
  const effectiveDateIso = candidates[resolvedIdx];
  const cutoffDateIso = subtractDaysFromWibDate(effectiveDateIso, cutoffLeadDays);
  const nextExecutionDateIso = candidates[Math.min(resolvedIdx + 1, candidates.length - 1)];
  const isPastCutoff = resolvedIdx > 0;

  return {
    frequency,
    scheduleDayOfMonth: safeDay,
    currentPeriodEffectiveDateIso: currentExecIso,
    currentPeriodCutoffDateIso: currentCutoffIso,
    effectiveDateIso,
    cutoffDateIso,
    nextExecutionDateIso,
    isCurrentPeriodPastCutoff: isPastCutoff,
    effectivePeriodLabel: formatWibPeriodLabel(effectiveDateIso),
    impactDescription: isPastCutoff
      ? 'Karena batas pengajuan siklus berjalan sudah lewat, perubahan berlaku pada siklus berikutnya.'
      : 'Perubahan berlaku pada siklus terdekat sebelum batas pengajuan.',
  };
}

export function composeReasonText(
  categoryLabel: string,
  reasonNote?: string | null
): string {
  const cleaned = reasonNote?.trim() ?? '';
  if (!cleaned) return categoryLabel;
  return `${categoryLabel}: ${cleaned}`;
}
