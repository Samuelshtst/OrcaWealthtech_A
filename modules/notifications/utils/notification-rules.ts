import type { AccountType } from '@/modules/auth/types/register';
import { DEFAULT_EXTERNAL_SAFE_BODY } from '../constants/notification';
import type {
  NotificationCategory,
  NotificationIconKey,
  NotificationSourceFeature,
} from '../types/notification';

/**
 * Pola data finansial pribadi atau kredensial sensitif yang dilarang keluar
 * ke kanal eksternal (email/push) sesuai PB-24 AC-4 & A7.
 */
const SENSITIVE_EXTERNAL_PATTERNS: ReadonlyArray<RegExp> = [
  /\b(?:rp|idr)\s*[\d.,]+/i,
  /\b(?:saldo|portofolio|nilai\s+pasar|unit|nab|nav|gaji|rekening|sid)\b/i,
  /\b(?:password|kata\s+sandi|otp|pin|token|secret|bearer|jwt)\b/i,
  /\b\d{1,3}(?:\.\d{3}){2,}\b/,
  /\b\d+(?:[.,]\d+)?\s*%\b/,
];

/**
 * Daftar prefix rute internal aplikasi yang diizinkan untuk navigasi detail notifikasi.
 */
const ALLOWED_ACTION_PATH_PREFIXES: ReadonlyArray<{
  prefix: string;
  allowedRoles: ReadonlyArray<AccountType>;
}> = [
  { prefix: '/dashboard/karyawan', allowedRoles: ['employee'] },
  { prefix: '/dashboard/perusahaan', allowedRoles: ['company_admin'] },
  { prefix: '/dashboard/individu', allowedRoles: ['individual'] },
  { prefix: '/profil', allowedRoles: ['employee', 'company_admin', 'individual'] },
  { prefix: '/verifikasi-kyc', allowedRoles: ['employee', 'individual'] },
  { prefix: '/keamanan', allowedRoles: ['employee', 'company_admin', 'individual'] },
  { prefix: '/aktivitas', allowedRoles: ['employee', 'company_admin', 'individual'] },
  { prefix: '/notifikasi', allowedRoles: ['employee', 'company_admin', 'individual'] },
  { prefix: '/organisasi', allowedRoles: ['company_admin', 'employee', 'individual'] },
  { prefix: '/peserta', allowedRoles: ['company_admin'] },
  { prefix: '/integrasi', allowedRoles: ['company_admin', 'employee'] },
  { prefix: '/payroll/siklus', allowedRoles: ['company_admin', 'employee'] },
  { prefix: '/payroll/penyelesaian-dana', allowedRoles: ['company_admin', 'employee'] },
  { prefix: '/orca-pod', allowedRoles: ['company_admin'] },
  { prefix: '/produk', allowedRoles: ['employee', 'individual'] },
  { prefix: '/akun-investor', allowedRoles: ['employee', 'individual'] },
  { prefix: '/pesan-investasi', allowedRoles: ['employee', 'individual'] },
  { prefix: '/pembayaran-rekening', allowedRoles: ['employee', 'individual'] },
  { prefix: '/pesanan/status', allowedRoles: ['employee', 'individual'] },
  { prefix: '/portofolio/penjualan-kembali', allowedRoles: ['employee', 'individual'] },
  {
    prefix: '/penanganan-transaksi',
    allowedRoles: ['employee', 'company_admin', 'individual'],
  },
  { prefix: '/program/persetujuan', allowedRoles: ['employee'] },
  { prefix: '/orca-stream/riwayat', allowedRoles: ['employee', 'individual'] },
  { prefix: '/orca-stream/portofolio', allowedRoles: ['employee', 'individual'] },
  { prefix: '/orca-stream', allowedRoles: ['employee'] },
  { prefix: '/orca-goals', allowedRoles: ['employee', 'individual'] },
  { prefix: '/orca-sonar', allowedRoles: ['employee', 'individual'] },
];

/**
 * Memeriksa apakah teks mengandung indikasi data finansial pribadi atau kredensial sensitif.
 */
export function containsSensitiveExternalContent(text: string): boolean {
  const normalized = text.trim();
  if (!normalized) return false;
  return SENSITIVE_EXTERNAL_PATTERNS.some((pattern) => pattern.test(normalized));
}

/**
 * Membatasi konten notifikasi kanal eksternal (AC-4 / A7) agar tidak pernah
 * membocorkan nominal Rupiah, saldo, unit, gaji, atau kredensial akun.
 */
export function sanitizeExternalNotificationBody(candidate?: string | null): {
  safeBody: string;
  wasRedacted: boolean;
} {
  const trimmed = candidate?.trim() ?? '';
  if (!trimmed) {
    return {
      safeBody: DEFAULT_EXTERNAL_SAFE_BODY,
      wasRedacted: false,
    };
  }

  if (containsSensitiveExternalContent(trimmed) || trimmed.length > 180) {
    return {
      safeBody: DEFAULT_EXTERNAL_SAFE_BODY,
      wasRedacted: true,
    };
  }

  return {
    safeBody: trimmed,
    wasRedacted: false,
  };
}

/**
 * Memvalidasi apakah `actionPath` merupakan rute internal yang aman (mencegah open redirect,
 * javascript: URI, atau path traversal).
 */
export function normalizeSafeActionPath(actionPath?: string | null): string | null {
  if (!actionPath) return null;
  const trimmed = actionPath.trim();
  if (!trimmed) return null;

  // Tolak URL absolut, protocol-relative (//), atau karakter kontrol/traversal
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('://') ||
    trimmed.includes('\\') ||
    trimmed.includes('..') ||
    /[\r\n\0]/.test(trimmed)
  ) {
    return null;
  }

  const pathnameOnly = trimmed.split(/[?#]/)[0] ?? '';
  const isKnownRoute = ALLOWED_ACTION_PATH_PREFIXES.some(
    (rule) => pathnameOnly === rule.prefix || pathnameOnly.startsWith(`${rule.prefix}/`)
  );

  return isKnownRoute ? trimmed : null;
}

/**
 * Memvalidasi apakah peran pengguna yang sedang login berhak mengakses `actionPath` tujuan (AC-2 / A9).
 */
export function isActionPathAllowedForRole(actionPath: string, role: AccountType): boolean {
  const safePath = normalizeSafeActionPath(actionPath);
  if (!safePath) return false;

  const pathnameOnly = safePath.split(/[?#]/)[0] ?? '';

  // Aturan khusus: /organisasi/undangan/[token] dapat dibuka calon admin; rute /organisasi lainnya khusus company_admin
  if (pathnameOnly === '/organisasi' || pathnameOnly.startsWith('/organisasi/')) {
    if (pathnameOnly.startsWith('/organisasi/undangan/')) {
      return true;
    }
    return role === 'company_admin';
  }

  // Urutkan prefix paling spesifik lebih dulu agar /orca-stream/portofolio diperiksa sebelum /orca-stream
  const sortedRules = [...ALLOWED_ACTION_PATH_PREFIXES].sort(
    (a, b) => b.prefix.length - a.prefix.length
  );

  for (const rule of sortedRules) {
    if (pathnameOnly === rule.prefix || pathnameOnly.startsWith(`${rule.prefix}/`)) {
      return rule.allowedRoles.includes(role);
    }
  }

  return false;
}

/**
 * Memetakan kombinasi `sourceFeature` + `eventType` ke kategori filter Pusat Pemberitahuan.
 */
export function resolveNotificationCategory(
  sourceFeature: NotificationSourceFeature | string,
  eventType: string
): Exclude<NotificationCategory, 'ALL'> {
  const normalizedEvent = eventType.toLowerCase();

  if (
    normalizedEvent.startsWith('invitation.') ||
    normalizedEvent.includes('invit') ||
    normalizedEvent.includes('undangan')
  ) {
    return 'INVITATION';
  }

  if (
    sourceFeature === 'AUTH_SECURITY' ||
    normalizedEvent.startsWith('security.') ||
    normalizedEvent.startsWith('auth.')
  ) {
    return 'SECURITY';
  }

  if (
    sourceFeature === 'TRANSACTION_STATUS' ||
    normalizedEvent.startsWith('transaction.')
  ) {
    return 'TRANSACTION';
  }

  if (
    sourceFeature === 'ORCA_STREAM' ||
    normalizedEvent.startsWith('instruction.')
  ) {
    return 'INSTRUCTION';
  }

  return 'PROGRAM_OTHER';
}

/**
 * Menentukan ikon lucide-react yang sesuai untuk kartu notifikasi.
 */
export function resolveNotificationIconKey(
  sourceFeature: NotificationSourceFeature | string,
  eventType: string
): NotificationIconKey {
  const category = resolveNotificationCategory(sourceFeature, eventType);

  switch (category) {
    case 'INVITATION':
      return 'users';
    case 'INSTRUCTION':
      return 'calendar-clock';
    case 'TRANSACTION':
      return eventType.toLowerCase().includes('delayed') ? 'clock' : 'receipt';
    case 'SECURITY':
      return 'shield-alert';
    default: {
      if (sourceFeature === 'ORCA_SONAR') return 'radar';
      if (sourceFeature === 'ORGANIZATION') return 'building';
      return 'bell';
    }
  }
}

/**
 * Memformat timestamp notifikasi ke label waktu relatif Bahasa Indonesia baku (selaras wf24 & mo24).
 */
export function formatRelativeNotificationTime(
  dateInput: Date | string,
  referenceNow: Date = new Date()
): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) {
    return 'Baru saja';
  }

  const diffMs = referenceNow.getTime() - date.getTime();
  if (diffMs < 60_000) {
    return 'Baru saja';
  }

  const diffMinutes = Math.floor(diffMs / 60_000);
  if (diffMinutes < 60) {
    return `${diffMinutes} menit lalu`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} jam lalu`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) {
    return 'Kemarin';
  }

  if (diffDays < 7) {
    return `${diffDays} hari lalu`;
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date);
}
