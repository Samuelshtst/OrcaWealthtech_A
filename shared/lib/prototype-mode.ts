/**
 * Utilitas bersama konfigurasi Mode Bypass Prototipe (aman digunakan di Server & Client).
 * PENTING: File ini DILARANG membaca variabel rahasia sisi server seperti SANDBOX_STATIC_OTP.
 */

export const PROTOTYPE_AUTO_VERIFIED_NOTE = '[PROTOTYPE AUTO-VERIFIED]' as const;

/**
 * Mengembalikan true apabila NEXT_PUBLIC_PROTOTYPE_MODE bernilai "true" (case-insensitive).
 */
export function isPrototypeModeEnabled(): boolean {
  return process.env.NEXT_PUBLIC_PROTOTYPE_MODE?.trim().toLowerCase() === 'true';
}
