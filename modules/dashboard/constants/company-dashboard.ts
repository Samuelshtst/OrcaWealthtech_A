import type { CompanyProgramStatus } from '../types/employee-dashboard';

export const COMPANY_DASHBOARD_PATH = '/dashboard/perusahaan';
export const COMPANY_PROFILE_PATH = '/profil';

/**
 * Ambang minimum default perlindungan kelompok kecil (AC-3 / AF-03).
 * Kelompok divisi dengan jumlah peserta di bawah ambang ini digabung ke "Lainnya*"
 * atau disembunyikan agar tidak mengidentifikasi karyawan secara individual.
 */
export const DEFAULT_MIN_DIVISION_PRIVACY_THRESHOLD = 5;

/** Label gabungan resmi untuk kelompok divisi kecil sesuai wf11 & mo11. */
export const SUPPRESSED_DIVISION_LABEL = 'Lainnya*';

/**
 * Daftar parameter/nilai kueri yang mengindikasikan upaya akses informasi investasi individu (EF-02 / AC-4).
 * Dashboard perusahaan hanya menyajikan metrik agregat dan wajib menolak permintaan saldo/portofolio pribadi.
 */
export const FORBIDDEN_INDIVIDUAL_QUERY_KEYS = [
  'userId',
  'employeeId',
  'karyawanId',
  'memberId',
  'portfolioId',
  'balanceId',
] as const;

export const FORBIDDEN_INDIVIDUAL_VIEW_VALUES = [
  'balance',
  'saldo',
  'portfolio',
  'portofolio',
  'individual',
  'individu',
  'employee',
  'karyawan',
  'investment',
  'investasi',
] as const;

/** Microcopy baku Bahasa Indonesia sesuai wf11-dashboard-perusahaan.md & mo11-dashboard-perusahaan.html. */
export const COMPANY_DASHBOARD_COPY = {
  pageTitle: 'Dashboard Perusahaan',
  pageSubtitle: 'Ringkasan partisipasi karyawan secara agregat.',
  roleLabel: 'Admin Perusahaan',
  loadingText: 'Memuat dashboard perusahaan...',

  // Kartu Status Program
  programStatusCardTitle: 'Status Program',
  companyLabel: 'Perusahaan:',
  programLabel: 'Program:',
  updatedPrefix: 'Diperbarui',
  noUpdateYet: 'Belum ada pembaruan data',
  reloadButton: 'Muat Ulang',

  // Kartu Metrik Agregat
  activeParticipantsTitle: 'Peserta Aktif',
  pendingVerificationTitle: 'Menunggu Verifikasi',
  participantUnit: 'karyawan',
  aggregateSubtitle: 'Jumlah agregat',

  // Empty State (AF-04)
  emptyTitle: 'Data program belum tersedia',
  emptyDescription: 'Angka partisipasi akan tampil setelah data tersedia.',

  // Kartu Partisipasi per Divisi
  divisionCardTitle: 'Partisipasi per Divisi',
  divisionPrivacyFootnote:
    '* Kelompok kecil digabung demi privasi karyawan. Rincian individu tersembunyi.',
  divisionHiddenAllNote:
    'Rincian partisipasi per divisi disembunyikan karena ukuran kelompok masih di bawah ambang privasi untuk mencegah identifikasi karyawan.',
  divisionHiddenRemainderNote:
    'Sebagian kelompok kecil lainnya disembunyikan karena jumlahnya masih di bawah ambang privasi karyawan.',
  divisionPrivacyBanner: 'Kelompok kecil digabung demi menjaga privasi karyawan.',

  // EF-01 (Sebagian gagal)
  partialErrorMessage:
    'Data ini sementara tidak tersedia. Bagian lain tetap dapat Anda gunakan.',

  // Catatan privasi bawah (AC-4)
  privacyNoticeFooter:
    'Hanya data agregat. Saldo dan portofolio karyawan tidak ditampilkan.',

  // AF-01 (Sesi berakhir)
  af01Title: 'Sesi Berakhir',
  af01Message: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
  af01Button: 'Masuk',

  // AF-02 (Tidak terverifikasi atau tidak berwenang)
  af02Title: 'Akses Ditolak',
  af02Message:
    'Akun Anda belum terverifikasi atau tidak berwenang atas organisasi ini, sehingga dashboard tidak dapat dibuka.',
  af02Button: 'Lihat Profil Saya',

  // EF-02 (Minta saldo/portofolio individu)
  ef02Message:
    'Informasi saldo dan portofolio karyawan tidak dapat diakses dari dashboard perusahaan.',

  // EF-03 (Lintas organisasi)
  ef03Title: 'Akses Ditolak',
  ef03Message:
    'Anda tidak memiliki akses ke data organisasi ini. Anda hanya dapat melihat data organisasi Anda sendiri.',
  ef03Button: 'Kembali ke Dashboard Saya',

  // Gangguan layanan menyeluruh
  loadFailedTitle: 'Dashboard Tidak Dapat Dimuat',
  loadFailedMessage:
    'Dashboard perusahaan belum dapat dimuat karena gangguan layanan. Silakan coba lagi.',
  retryButton: 'Coba Lagi',
} as const;

export const COMPANY_PROGRAM_STATUS_BADGE: Record<
  CompanyProgramStatus,
  { label: string; tone: 'success' | 'warning' | 'error' }
> = {
  active: { label: 'Aktif', tone: 'success' },
  pending_activation: { label: 'Belum Tersedia', tone: 'warning' },
  suspended: { label: 'Ditangguhkan', tone: 'error' },
  unavailable: { label: 'Belum Tersedia', tone: 'warning' },
};

export function resolvePrivacyThreshold(rawValue?: string): number {
  if (!rawValue) return DEFAULT_MIN_DIVISION_PRIVACY_THRESHOLD;
  const parsed = Number.parseInt(rawValue, 10);
  if (!Number.isFinite(parsed) || parsed < 2) {
    return DEFAULT_MIN_DIVISION_PRIVACY_THRESHOLD;
  }
  return parsed;
}
