import type { AccountStatus, AccountType } from './register';

/** Nilai formulir login mentah di sisi klien. */
export interface LoginFormValues {
  email: string;
  password: string;
}

export type LoginFieldName = keyof LoginFormValues;
export type LoginFieldErrors = Partial<Record<LoginFieldName, string>>;

export type LoginFailureCode =
  | 'INVALID_CREDENTIALS'
  | 'ACCOUNT_PENDING'
  | 'ACCOUNT_DISABLED'
  | 'SERVICE_UNAVAILABLE'
  | 'SESSION_FAILED';

/** Respons aman login ke klien (tanpa token mentah, hash password, maupun ID internal). */
export type LoginResult =
  | { ok: true; accountType: AccountType; redirectTo: string }
  | { ok: false; code: 'VALIDATION'; fieldErrors: LoginFieldErrors }
  | { ok: false; code: LoginFailureCode };

/** Query reason yang diakui oleh halaman /login (PB-02 & PB-03). */
export const LOGIN_NOTICE_REASONS = [
  'logged_out',
  'session_expired',
  'auth_required',
] as const;

export type LoginNoticeReason = (typeof LOGIN_NOTICE_REASONS)[number];

/** Profil ringkas pengguna terautentikasi yang aman dipakai di UI privat. */
export interface AuthSessionUser {
  id: string;
  email: string;
  fullName: string;
  accountType: AccountType;
  accountStatus: AccountStatus;
}

/** Sesi aktif yang telah tervalidasi terhadap JWT dan tabel user_sessions. */
export interface AuthenticatedSession {
  sessionId: string;
  expiresAt: Date;
  user: AuthSessionUser;
}

export type LogoutFailureCode = 'SERVICE_UNAVAILABLE' | 'REVOKE_FAILED';

/** Respons aman logout ke klien (PB-03). */
export type LogoutResult =
  | { ok: true; reason: 'logged_out' | 'session_expired'; redirectTo: string }
  | { ok: false; code: LogoutFailureCode };
