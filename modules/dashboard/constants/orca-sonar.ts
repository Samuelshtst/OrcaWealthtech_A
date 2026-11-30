import type {
  SonarCategory,
  SonarContentType,
  SonarTriggerContext,
} from '../types/orca-sonar';

export const ORCA_SONAR_PATH = '/orca-sonar';

export const SONAR_CONTENT_TYPES = [
  'ARTICLE',
  'BEHAVIORAL_REMINDER',
  'RISK_LITERACY',
] as const;

export const SONAR_CATEGORIES = [
  'CONSISTENCY',
  'RISK_UNDERSTANDING',
  'EMERGENCY_HABIT',
  'GENERAL_LITERACY',
] as const;

export const SONAR_TRIGGER_CONTEXTS = [
  'PRE_PAYROLL_CYCLE',
  'INVESTMENT_STREAK_APPRECIATION',
  'RDPU_RISK_LITERACY_TIP',
  'GOAL_HABIT_CHECKIN',
  'PERIODIC_LITERACY',
] as const;

export const ORCA_SONAR_AUDIT_ACTIONS = {
  accessDenied: 'dashboard.sonar.access_denied',
  contentRead: 'dashboard.sonar.content_read',
  reminderDismissed: 'dashboard.sonar.reminder_dismissed',
  preferenceUpdated: 'dashboard.sonar.preference_updated',
} as const;

export const SONAR_CATEGORY_META: Record<
  SonarCategory,
  { label: string; badgeVariant: 'info' | 'warning' | 'success' | 'muted' }
> = {
  CONSISTENCY: {
    label: 'Konsistensi Rutin',
    badgeVariant: 'info',
  },
  RISK_UNDERSTANDING: {
    label: 'Literasi Risiko',
    badgeVariant: 'warning',
  },
  EMERGENCY_HABIT: {
    label: 'Kebiasaan Dana Darurat',
    badgeVariant: 'success',
  },
  GENERAL_LITERACY: {
    label: 'Literasi Umum',
    badgeVariant: 'muted',
  },
};

export const SONAR_CONTENT_TYPE_LABELS: Record<SonarContentType, string> = {
  ARTICLE: 'Edukasi Singkat',
  BEHAVIORAL_REMINDER: 'Pengingat Perilaku',
  RISK_LITERACY: 'Tips Profil Risiko',
};

export const SONAR_TRIGGER_META: Record<
  SonarTriggerContext,
  { badgeLabel: string; shortTitle: string }
> = {
  PRE_PAYROLL_CYCLE: {
    badgeLabel: 'Menjelang Siklus Payroll',
    shortTitle: 'Pengingat Menjelang Siklus Payroll',
  },
  INVESTMENT_STREAK_APPRECIATION: {
    badgeLabel: 'Apresiasi Konsistensi',
    shortTitle: 'Apresiasi Kebiasaan Rutin Anda',
  },
  RDPU_RISK_LITERACY_TIP: {
    badgeLabel: 'Tips Profil Risiko RDPU',
    shortTitle: 'Memahami Karakteristik & Risiko RDPU',
  },
  GOAL_HABIT_CHECKIN: {
    badgeLabel: 'Tinjauan Kebiasaan Finansial',
    shortTitle: 'Pengingat Kebiasaan Finansial',
  },
  PERIODIC_LITERACY: {
    badgeLabel: 'Edukasi Berkala',
    shortTitle: 'Catatan Literasi Finansial',
  },
};

/** Microcopy baku Bahasa Indonesia sesuai us22, uf22, wf22, dan mo22. */
export const ORCA_SONAR_COPY = {
  pageTitle: 'Orca Sonar',
  pageSubtitle: 'Edukasi finansial netral',
  disclaimerBanner:
    'Materi edukatif, bukan rekomendasi beli/jual atau jaminan imbal hasil.',
  detailFooterDisclaimer:
    'Materi ini bersifat edukatif dan bukan rekomendasi beli/jual atau jaminan imbal hasil.',
  nonBlockingNote:
    'Anda tetap dapat melanjutkan instruksi tanpa membaca pengingat ini.',
  reminderDismissedBanner:
    'Pengingat ditutup. Anda tetap dapat melanjutkan instruksi seperti biasa.',
  preferenceCardTitle: 'Preferensi Pengingat',
  preferenceSummaryTitle: 'Pengingat Non-Esensial',
  preferenceToggleLabel: 'Pengingat non-esensial',
  preferenceEssentialNote:
    'Pemberitahuan keamanan dan status layanan tetap dikirim.',
  preferenceDisabledBanner:
    'Pengingat non-esensial sedang dinonaktifkan. Pemberitahuan keamanan dan status layanan tetap dikirim.',
  preferenceUnavailableBanner:
    'Preferensi pengingat belum dapat dipastikan. Materi tetap ditampilkan tanpa pengingat non-esensial.',
  preferenceSavedToast: 'Preferensi pengingat berhasil disimpan.',
  preferenceDisabledToast: 'Pengingat non-esensial telah dinonaktifkan.',
  preferenceSaveError: 'Preferensi belum tersimpan. Silakan coba lagi.',
  contentReadToast: 'Materi ditandai sudah dibaca.',
  reminderDismissedToast: 'Pengingat ditutup. Instruksi Anda tetap berjalan seperti biasa.',
  sourceUnavailableLabel: 'Tidak tersedia',
  emptyTitle: 'Belum ada materi edukasi',
  emptyDescription: 'Materi akan tampil di sini setelah tersedia.',
  emptyBackCta: 'Kembali ke Dashboard',
  contentUnavailableBanner:
    'Materi ini sudah tidak tersedia. Silakan pilih materi lain.',
  contentUnavailableCta: 'Ke Daftar Materi',
  loadErrorBanner: 'Materi belum dapat dimuat. Silakan coba lagi.',
  loadingText: 'Memuat materi edukasi...',
  savingText: 'Menyimpan...',
  sessionExpiredMessage:
    'Sesi Anda telah berakhir. Silakan masuk kembali untuk membuka Orca Sonar.',
  roleNotAllowedTitle: 'Orca Sonar tidak tersedia',
  roleNotAllowedMessage:
    'Orca Sonar hanya tersedia untuk karyawan peserta program dan customer individu.',
  inactiveAccountTitle: 'Akun Belum Aktif',
  inactiveAccountMessage:
    'Selesaikan verifikasi akun Anda untuk mengakses materi edukasi Orca Sonar.',
  dashboardCardTitle: 'Orca Sonar',
  dashboardCardSubtitle: 'Edukasi singkat & pengingat perilaku netral',
  dashboardOpenAllCta: 'Buka Orca Sonar',
  readBadgeLabel: 'Sudah dibaca',
  unreadBadgeLabel: 'Baru',
  markReadButton: 'Tandai Sudah Dibaca',
  readActionButton: 'Baca Materi',
  dismissReminderButton: 'Tutup Pengingat',
  managePreferenceButton: 'Atur Pengingat',
  savePreferenceButton: 'Simpan Perubahan',
  cancelButton: 'Batalkan',
  retryButton: 'Coba Lagi',
  backToListLabel: 'Orca Sonar',
} as const;

const WIB_MONTHS_SHORT = [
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

/** Memformat tanggal publikasi materi ke format WIB ringkas sesuai mo22 (contoh: "12 Okt 2026"). */
export function formatSonarDate(isoString: string | null | undefined): string | null {
  if (!isoString) return null;
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return null;

  const wibTime = new Date(parsed.getTime() + 7 * 60 * 60 * 1000);
  const day = wibTime.getUTCDate();
  const month = WIB_MONTHS_SHORT[wibTime.getUTCMonth()];
  const year = wibTime.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

export function buildSonarDetailPath(slug: string): string {
  return `${ORCA_SONAR_PATH}/${encodeURIComponent(slug)}`;
}
