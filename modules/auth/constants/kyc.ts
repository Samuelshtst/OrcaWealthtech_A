import type { KycStatus } from '../types/kyc';

export const KYC_VERIFY_PATH = '/verifikasi-kyc';

export const KYC_CONSENT_VERSION = '2026-12-kyc-v1';
export const KYC_MAX_FILE_SIZE_MB = 5;
export const KYC_MAX_FILE_SIZE_BYTES = KYC_MAX_FILE_SIZE_MB * 1024 * 1024;
export const KYC_ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png'] as const;

export const KYC_DEFAULT_PARTNER = {
  code: 'MITRA-KYC-SIMULASI',
  name: 'PT Verifikasi Mitra Sejahtera (Mitra KYC Simulasi)',
  shortName: 'Mitra KYC Simulasi',
  isSimulated: true,
} as const;

/** Kode aksi audit PB-27 (PB-25 append-only, tanpa NIK mentah/biner dokumen). */
export const KYC_AUDIT_ACTIONS = {
  submitted: 'auth.kyc.submitted',
  resubmitted: 'auth.kyc.resubmitted',
  statusUpdated: 'auth.kyc.status_updated',
  partnerUnavailable: 'auth.kyc.partner_unavailable',
  callbackQuarantined: 'auth.kyc.callback_quarantined',
  accessDenied: 'auth.kyc.access_denied',
} as const;

export const KYC_STATUS_META: Record<
  KycStatus,
  {
    badgeLabel: string;
    badgeVariant: 'muted' | 'warning' | 'success' | 'error' | 'info';
    summaryText: (partnerName: string) => string;
  }
> = {
  NOT_STARTED: {
    badgeLabel: 'Belum Diajukan',
    badgeVariant: 'muted',
    summaryText: () => 'Anda belum pernah mengajukan verifikasi identitas.',
  },
  PENDING: {
    badgeLabel: 'Menunggu Verifikasi',
    badgeVariant: 'warning',
    summaryText: () =>
      'Pengajuan Anda sedang diperiksa oleh mitra. Hasil pemeriksaan ditentukan oleh mitra KYC.',
  },
  APPROVED: {
    badgeLabel: 'Berhasil',
    badgeVariant: 'success',
    summaryText: (partnerName: string) =>
      `Verifikasi identitas Anda dinyatakan berhasil oleh ${partnerName}.`,
  },
  NEEDS_CORRECTION: {
    badgeLabel: 'Perlu Perbaikan',
    badgeVariant: 'error',
    summaryText: () => 'Verifikasi memerlukan perbaikan. Lengkapi data berikut:',
  },
  REJECTED: {
    badgeLabel: 'Ditolak',
    badgeVariant: 'error',
    summaryText: () =>
      'Verifikasi identitas tidak dapat dilanjutkan. Anda belum dapat melanjutkan transaksi yang mensyaratkan KYC.',
  },
  ERROR: {
    badgeLabel: 'Gangguan Teknis',
    badgeVariant: 'warning',
    summaryText: () =>
      'Layanan verifikasi belum dapat dihubungi. Status Anda belum berhasil. Silakan coba lagi nanti.',
  },
};

/** Microcopy baku Bahasa Indonesia (sapaan "Anda") sesuai wf27 & mo27. */
export const KYC_COPY = {
  pageTitle: 'Verifikasi Identitas (KYC)',
  breadcrumbRoot: 'Orca Stream',
  breadcrumbCurrent: 'Verifikasi KYC',
  simulationNotice: 'Mode simulasi: hasil ini bukan verifikasi KYC resmi.',
  stepLabels: ['Informasi', 'Data & Dokumen', 'Status'] as const,

  // Langkah 1: Informasi & Persetujuan
  infoTitle: 'Informasi dan Persetujuan Data Identitas',
  infoIntro: 'Tinjau tujuan dan data yang digunakan, lalu setujui pemrosesan data identitas Anda.',
  infoDataHeading: 'Data yang akan digunakan:',
  infoDataItems: [
    'Nama lengkap & Nomor Induk Kependudukan (NIK)',
    'Tanggal lahir sesuai dokumen resmi',
    'Foto/Scan dokumen identitas asli (KTP)',
  ] as const,
  consentLabel:
    'Saya menyetujui pemrosesan data identitas saya untuk keperluan verifikasi KYC oleh mitra terpilih.',
  consentRequiredError:
    'Centang persetujuan untuk melanjutkan. Data Anda belum dikirim ke mitra.',
  privacyNote: 'Data identitas Anda dilindungi dan hanya digunakan untuk verifikasi KYC.',
  continueButton: 'Lanjutkan',
  backButton: 'Kembali',

  // Langkah 2: Formulir Data & Dokumen
  backToInfoButton: 'Kembali ke Informasi',
  formTitle: 'Formulir Data & Dokumen Identitas',
  fullNameLabel: 'Nama sesuai identitas',
  fullNamePlaceholder: 'Contoh: Budi Santoso',
  nikLabel: 'Nomor identitas (NIK)',
  nikPlaceholder: '16 digit NIK KTP',
  dobLabel: 'Tanggal lahir',
  documentLabel: 'Dokumen identitas (KTP)',
  uploadPrompt: 'Unggah Foto Dokumen',
  uploadHelper: `Format JPG atau PNG, maksimal ${KYC_MAX_FILE_SIZE_MB} MB`,
  useSimulatedDocButton: 'Gunakan Dokumen KTP Simulasi',
  submitButton: 'Ajukan Verifikasi',
  submittingButton: 'Mengirim Pengajuan...',
  cancelButton: 'Batalkan',
  duplicatePendingNote: 'Pengajuan Anda sudah tercatat. Mohon tunggu, jangan kirim ulang.',

  // Validasi B
  fullNameRequired: 'Nama sesuai identitas wajib diisi.',
  nikInvalid: 'Nomor identitas harus 16 digit angka.',
  dobInvalid: 'Masukkan tanggal lahir yang valid.',
  dobUnderage: 'Usia minimum untuk verifikasi identitas adalah 17 tahun.',
  docRequired: `Unggah foto dokumen identitas (JPG/PNG, maks ${KYC_MAX_FILE_SIZE_MB} MB).`,
  docFormatInvalid: 'Format file tidak didukung. Gunakan JPG atau PNG.',
  docSizeExceeded: `Ukuran file melebihi batas maksimal ${KYC_MAX_FILE_SIZE_MB} MB.`,

  // Langkah 3: Status & Riwayat
  loadingStatus: 'Memuat status verifikasi...',
  emptyTitle: 'Belum Ada Pengajuan KYC',
  emptySubtitle: 'Anda belum pernah mengajukan verifikasi identitas.',
  startVerificationButton: 'Mulai Verifikasi',
  statusCardTitle: 'Status Pengajuan Identitas',
  summaryCardHeading: 'Ringkasan Data Terverifikasi',
  historyHeading: 'Riwayat Pengajuan',
  historyPreservedNote: 'Riwayat pengajuan sebelumnya tetap tersimpan.',
  reloadStatusButton: 'Muat Ulang Status',
  reloadingStatusButton: 'Memperbarui...',
  updateDataButton: 'Perbarui Data',
  resubmitButton: 'Ajukan Ulang',
  resubmitNotAllowedNote: 'Pengajuan ulang belum tersedia untuk status ini.',
  goToDashboardButton: 'Ke Dashboard',
  helpButton: 'Hubungi Bantuan',
  retryButton: 'Coba Lagi',

  // Error & Alternative Flows E, F, AC-4
  timeoutBanner:
    'Layanan verifikasi belum dapat dihubungi. Status Anda belum berhasil. Silakan coba lagi nanti.',
  invalidCallbackBanner:
    'Pembaruan status tidak dapat diverifikasi dan belum kami gunakan. Status Anda belum berhasil.',
  txBlockedTitle: 'Verifikasi KYC Diperlukan',
  txBlockedMessage:
    'Transaksi belum dapat dilanjutkan. Selesaikan verifikasi KYC terlebih dahulu.',
  roleNotAllowedTitle: 'Verifikasi KYC Investor Tidak Berlaku untuk Peran Ini',
  roleNotAllowedMessage:
    'Alur verifikasi KYC ini diperuntukkan bagi akun Karyawan dan Customer Individu yang akan berinvestasi.',
} as const;

/** Menyamarkan NIK 16 digit menjadi format aman (contoh: 3174••••••••0001). */
export function maskNik(nik: string): string {
  const digits = nik.replace(/\D/g, '');
  if (digits.length < 8) return '••••••••';
  return `${digits.slice(0, 4)}••••••••${digits.slice(-4)}`;
}

/** Memformat timestamp WIB untuk tampilan status & riwayat KYC (contoh: 25 Nov 2026, 10:05 WIB). */
export function formatKycWibDateTime(dateInput: Date | string | null | undefined): string {
  if (!dateInput) return 'Tidak tersedia';
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return 'Tidak tersedia';

  const datePart = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date);

  const timePart = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  })
    .format(date)
    .replace('.', ':');

  return `${datePart}, ${timePart} WIB`;
}
