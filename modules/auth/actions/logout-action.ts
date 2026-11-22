'use server';

import { revokeCurrentSession } from '../server/revoke-session';
import type { LogoutResult } from '../types/login';

/**
 * Server action Logout (PB-03).
 * Mencabut sesi aktif pada database lalu membersihkan cookie sesi httpOnly.
 */
export async function logoutAction(): Promise<LogoutResult> {
  return revokeCurrentSession();
}
