import { formatRupiah } from '@/shared/lib/format';
import { formatBpsToPercent } from './rdpu-catalog';
import type {
  ContributionFrequency,
  ContributionType,
  ProgramConsentStatus,
} from '../types/program-consent';

export const PROGRAM_CONSENT_PATH = '/program/persetujuan';

export const CONTRIBUTION_AMOUNT_MIN_IDR = 10_000;
export const CONTRIBUTION_AMOUNT_MAX_IDR = 100_000_000;
export const CONTRIBUTION_PERCENTAGE_MIN_BPS = 50; // 0,50%
export const CONTRIBUTION_PERCENTAGE_MAX_BPS = 5_000; // 50,00%

export const CONTRIBUTION_AMOUNT_PRESETS: readonly number[] = [
  100_000,
  250_000,
  500_000,
  1_000_000,
] as const;

export const CONTRIBUTION_PERCENTAGE_PRESETS_BPS: readonly number[] = [
  200, // 2%
  500, // 5%
  1_000, // 10%
  1_500, // 15%
] as const;

export const PROGRAM_CONSENT_AUDIT_ACTIONS = {
  recorded: 'investment.consent.recorded',
  updated: 'investment.consent.updated',
  revoked: 'investment.consent.revoked',
} as const;

export const PROGRAM_CONSENT_FREQUENCY_LABELS: Record<ContributionFrequency, string> = {
  monthly: 'Bulanan (per siklus payroll)',
  biweekly: 'Dua Mingguan (per siklus payroll)',
};

export const PROGRAM_CONSENT_FREQUENCY_SHORT_LABELS: Record<ContributionFrequency, string> = {
  monthly: 'Bulanan',
  biweekly: 'Dua Mingguan',
};

export const PROGRAM_CONSENT_STATUS_META: Record<
  ProgramConsentStatus,
  { label: string; tone: 'success' | 'info' | 'warning' | 'error' | 'muted' }
> = {
  active: { label: 'Aktif', tone: 'success' },
  superseded: { label: 'Diperbarui', tone: 'info' },
  revoked: { label: 'Dicabut', tone: 'error' },
  expired: { label: 'Kedaluwarsa', tone: 'muted' },
};

export const REVOKE_REASON_SUGGESTIONS: readonly string[] = [
  'Ingin menjeda kontribusi investasi sementara',
  'Menyesuaikan kebutuhan keuangan bulanan',
  'Berencana memilih produk RDPU lain nanti',
] as const;

/** Microcopy baku Bahasa Indonesia selaras wf16-persetujuan-eksplisit-program-investasi.md & mo16. */
export const PROGRAM_CONSENT_COPY = {
  pageTitle: 'Persetujuan Program Investasi',
  pageSubtitle: 'Baca informasi program, atur kontribusi berkala, lalu berikan persetujuan Anda.',
  updatePageTitle: 'Perbarui Instruksi & Persetujuan Program',
  updatePageSubtitle:
    'Tinjau perubahan produk, nominal/persentase, atau frekuensi, lalu berikan persetujuan ulang.',
  confirmTitle: 'Konfirmasi Persetujuan',
  confirmSubtitle: 'Tinjau ringkasan sebelum mengonfirmasi.',

  step1Label: 'Langkah 1 dari 2: Tinjau',
  step2Label: 'Langkah 2 dari 2: Konfirmasi',
  loadingText: 'Memuat informasi program...',
  savingButtonText: 'Menyimpan Persetujuan...',
  confirmButtonText: 'Konfirmasi Persetujuan',
  continueButtonText: 'Lanjutkan',
  cancelButtonText: 'Batal',
  backButtonText: 'Kembali',
  readMoreLabel: 'Baca Selengkapnya',
  hideMoreLabel: 'Sembunyikan',
  retryButtonText: 'Coba Lagi',

  // Checkbox Persetujuan Eksplisit (tidak boleh tercentang secara default)
  checkboxTermsLabel:
    'Saya telah membaca dan menyetujui ketentuan program serta risiko investasi.',
  checkboxPayrollLabel:
    'Saya menyetujui instruksi pemotongan kontribusi berkala melalui siklus payroll perusahaan ke mitra investasi berizin.',
  checkboxPersonalLabel:
    'Saya memberikan persetujuan ini secara sadar dan mandiri oleh diri saya sendiri, bukan oleh admin perusahaan atau pihak lain.',
  checkboxValidationHint: 'Centang seluruh pernyataan persetujuan untuk melanjutkan.',

  selfOnlyNotice:
    'Persetujuan hanya dapat diberikan oleh Anda sendiri, bukan oleh admin perusahaan.',
  timestampNotice: 'Waktu dicatat saat Anda mengonfirmasi.',
  noDeductionNotice:
    'Tidak ada pemotongan gaji atau transaksi otomatis yang berjalan sebelum Anda mengonfirmasi persetujuan ini.',

  // Status sukses & aktif (AC-3, AF-03)
  successTitle: 'Persetujuan Tercatat',
  successBadge: 'Tercatat',
  existingTitle: 'Persetujuan & Instruksi Aktif',
  existingBadge: 'Aktif',
  updatedSuccessMessage:
    'Perubahan instruksi dan persetujuan baru Anda telah tercatat. Persetujuan sebelumnya ditandai sebagai diperbarui.',
  revokedSuccessMessage:
    'Persetujuan dan instruksi berkala Anda telah dihentikan/dicabut. Tidak ada pemotongan payroll baru yang akan diproses.',

  // AF-01..AF-06 & EF-01..EF-04 (persis wf16/mo16)
  af01SessionTitle: 'Sesi Berakhir',
  af01SessionMessage: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
  af01SessionButton: 'Masuk',

  af01InactiveTitle: 'Akun Belum Aktif',
  af01InactiveMessage: 'Akun Anda belum aktif, sehingga persetujuan belum dapat diberikan.',
  af01InactiveButton: 'Lihat Profil Saya',

  af02Title: 'Belum Memenuhi Syarat',
  af02Message:
    'Keanggotaan atau program Anda belum memenuhi syarat untuk memberikan persetujuan.',
  af02RoleAdminDetail:
    'Admin perusahaan tidak dapat memberikan persetujuan atas nama karyawan. Gunakan akun karyawan peserta program yang bersangkutan.',
  af02RoleIndividualDetail:
    'Fitur persetujuan program investasi via payroll hanya berlaku untuk karyawan peserta program perusahaan mitra.',
  af02UnlinkedDetail:
    'Akun Anda belum terhubung aktif ke perusahaan mitra. Selesaikan penghubungan keanggotaan karyawan terlebih dahulu.',
  af02ProgramInactiveDetail:
    'Program manfaat investasi perusahaan Anda saat ini belum aktif atau sedang ditangguhkan.',
  af02ButtonProfile: 'Lihat Profil Saya',
  af02ButtonLinking: 'Selesaikan Penghubungan',

  af04Banner:
    'Anda keluar tanpa memberikan persetujuan. Tidak ada persetujuan yang disimpan.',
  af05ModalTitle: 'Batalkan konfirmasi?',
  af05ModalBody: 'Tidak ada persetujuan yang akan dicatat.',
  af05StayButton: 'Tetap di Sini',
  af05LeaveButton: 'Ya, Batalkan',

  ef01Title: 'Informasi Belum Tersedia',
  ef01Message:
    'Dokumen ketentuan belum tersedia, sehingga persetujuan belum dapat dilakukan.',
  ef01BackButton: 'Kembali',

  ef02Banner:
    'Persetujuan tidak dapat diproses karena data keanggotaan atau status program Anda telah berubah.',
  ef03Banner: 'Persetujuan belum tercatat karena gangguan layanan. Silakan coba lagi.',
  ef04Status: 'Persetujuan Anda sedang diproses. Mohon tunggu.',

  // Pengelolaan aktif & pencabutan
  editButtonLabel: 'Ubah Kontribusi / Produk',
  revokeButtonLabel: 'Hentikan / Cabut Persetujuan',
  revokeModalTitle: 'Hentikan & Cabut Persetujuan?',
  revokeModalBody:
    'Mencabut persetujuan akan menghentikan instruksi investasi berkala melalui payroll untuk siklus berikutnya. Riwayat bukti persetujuan tetap tersimpan sebagai jejak audit.',
  revokeConfirmCheckbox:
    'Saya memahami dan menyetujui pencabutan persetujuan serta penghentian instruksi investasi berkala saya.',
  revokeSubmitLabel: 'Ya, Hentikan Persetujuan',
  revokeSubmittingLabel: 'Menghentikan Persetujuan...',

  // Riwayat & Audit Trail
  historyHeading: 'Riwayat Persetujuan & Bukti Audit',
  historyEmptyText: 'Belum ada riwayat persetujuan yang tercatat pada akun Anda.',
} as const;

export function formatContributionDisplay(
  type: ContributionType,
  amountIdr: number | null,
  percentageBps: number | null
): string {
  if (type === 'fixed_amount' && amountIdr !== null) {
    return formatRupiah(amountIdr);
  }
  if (type === 'percentage' && percentageBps !== null) {
    return `${formatBpsToPercent(percentageBps)} dari gaji`;
  }
  return '-';
}

export function formatTermsUpdatedBanner(newVersion: string): string {
  return `Ketentuan program telah diperbarui ke versi ${newVersion}. Mohon baca dan tinjau ulang sebelum mengonfirmasi.`;
}

export function formatConsentRecordedMessage(version: string): string {
  return `Persetujuan Anda telah tercatat (versi ${version}). Persetujuan ini menjadi prasyarat pengaturan instruksi.`;
}

export function formatConsentExistingMessage(version: string, formattedTime: string): string {
  return `Anda sudah memberikan persetujuan (versi ${version}) pada ${formattedTime}.`;
}
