import type { AccountType } from '../types/register';
import type {
  LoginFailureCode,
  LoginNoticeReason,
  LogoutFailureCode,
} from '../types/login';

export const REGISTER_PATH = '/register';
export const HELP_PATH = '/bantuan';

/** Peta tujuan dashboard otoritatif berdasarkan accountType (PB-02, PB-10, & PB-11). */
export const DASHBOARD_ROUTES: Record<
  AccountType,
  { slug: 'karyawan' | 'perusahaan' | 'individual'; path: string; label: string }
> = {
  employee: {
    slug: 'karyawan',
    path: '/dashboard/karyawan',
    label: 'Dashboard Karyawan',
  },
  company_admin: {
    slug: 'perusahaan',
    path: '/dashboard/perusahaan',
    label: 'Dashboard Perusahaan',
  },
  individual: {
    slug: 'individual',
    path: '/dashboard/individual',
    label: 'Dashboard Customer Individu',
  },
};

export function getAccountTypeByDashboardSlug(slug: string): AccountType | null {
  switch (slug) {
    case 'karyawan':
    case 'employee':
      return 'employee';
    case 'perusahaan':
    case 'company':
      return 'company_admin';
    case 'individual':
      return 'individual';
    default:
      return null;
  }
}

/** Microcopy validasi form Login sesuai wf2-login.md & mo2-login.html. */
export const LOGIN_MESSAGES = {
  emailRequired: 'Email wajib diisi.',
  emailFormat: 'Format email belum sesuai. Contoh: nama@perusahaan.com',
  passwordRequired: 'Kata sandi wajib diisi.',
} as const;

/** Panel kiri AuthShell untuk halaman Login (wf2-login.md & mo2-login.html). */
export const LOGIN_SHELL_COPY = {
  heading: 'Wujudkan kesejahteraan finansial, mulai dari gaji Anda.',
  description: 'Satu pintu masuk untuk karyawan, perusahaan mitra, dan investor individu.',
  securityNote: 'Autentikasi dan sesi diverifikasi di sisi server',
} as const;

export interface LoginAlertCopy {
  tone: 'error' | 'warning';
  title: string;
  body: string;
  pill?: string;
  showHelpLink?: boolean;
  showRetry?: boolean;
}

/** Banner error/warning hasil autentikasi server (A3–A8 pada mo2-login.html). */
export const LOGIN_ALERTS: Record<LoginFailureCode, LoginAlertCopy> = {
  INVALID_CREDENTIALS: {
    tone: 'error',
    title: 'Email atau kata sandi tidak valid',
    body: 'Periksa kembali email dan kata sandi Anda, lalu coba lagi.',
  },
  ACCOUNT_PENDING: {
    tone: 'warning',
    pill: 'Menunggu Verifikasi',
    title: 'Akun Anda belum aktif',
    body: 'Akun ini masih menunggu verifikasi sehingga belum dapat digunakan untuk masuk. Selesaikan verifikasi atau tunggu persetujuan, lalu coba masuk kembali.',
  },
  ACCOUNT_DISABLED: {
    tone: 'error',
    title: 'Akun dinonaktifkan',
    body: 'Akses ke akun ini sedang tidak tersedia. Hubungi tim bantuan Orca Wealthtech untuk informasi lebih lanjut.',
    showHelpLink: true,
  },
  SERVICE_UNAVAILABLE: {
    tone: 'error',
    title: 'Layanan sedang terganggu',
    body: 'Kami belum dapat memeriksa akun Anda saat ini. Silakan coba lagi beberapa saat lagi.',
    showRetry: true,
  },
  SESSION_FAILED: {
    tone: 'error',
    title: 'Masuk belum berhasil',
    body: 'Sesi Anda belum dapat dibuat sehingga Anda belum bisa dialihkan ke dashboard. Silakan coba lagi.',
    showRetry: true,
  },
};

/** Banner status di halaman /login setelah logout / sesi berakhir / akses privat (wf3-logout.md). */
export const LOGIN_NOTICE_BANNERS: Record<
  LoginNoticeReason,
  { tone: 'success' | 'info'; title: string; body: string }
> = {
  logged_out: {
    tone: 'success',
    title: 'Anda telah keluar dari akun.',
    body: 'Sesi Anda di perangkat ini telah diakhiri dengan aman.',
  },
  session_expired: {
    tone: 'info',
    title: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
    body: 'Untuk keamanan akun Anda, silakan masuk ulang dengan email dan kata sandi Anda.',
  },
  auth_required: {
    tone: 'info',
    title: 'Silakan masuk untuk melanjutkan.',
    body: 'Halaman yang Anda tuju memerlukan sesi masuk yang aktif.',
  },
};

/** Microcopy baku PB-03 Logout (wf3-logout.md & brand guideline). */
export const LOGOUT_COPY = {
  triggerLabel: 'Keluar Akun',
  modalTitle: 'Keluar dari akun?',
  modalDescription:
    'Sesi Anda di perangkat ini akan diakhiri. Anda perlu masuk lagi untuk membuka dashboard.',
  confirmLabel: 'Ya, Keluar',
  retryLabel: 'Coba Lagi',
  cancelLabel: 'Batal',
  loadingLabel: 'Memproses...',
  errors: {
    SERVICE_UNAVAILABLE: {
      title: 'Keluar belum dapat dikonfirmasi',
      body: 'Keluar belum dapat dikonfirmasi karena layanan sedang terganggu. Silakan coba lagi.',
    },
    REVOKE_FAILED: {
      title: 'Keluar belum berhasil',
      body: 'Keluar belum berhasil. Sesi Anda belum dapat diakhiri. Silakan coba lagi.',
    },
  } satisfies Record<LogoutFailureCode, { title: string; body: string }>,
} as const;
