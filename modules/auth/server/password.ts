import 'server-only';
import { compare, hash } from 'bcryptjs';

/** Cost factor bcrypt (2^12 putaran). */
const BCRYPT_COST = 12;

export function hashPassword(password: string): Promise<string> {
  return hash(password, BCRYPT_COST);
}

export function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return compare(password, passwordHash);
}
