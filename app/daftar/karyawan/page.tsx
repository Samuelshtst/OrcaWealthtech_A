import type { Metadata } from 'next';
import { KaryawanRegistrationView } from '@/modules/auth';

export const metadata: Metadata = {
  title: 'Pendaftaran & Verifikasi Karyawan | Orca Wealthtech',
  description: 'Hubungkan akun Anda dengan program benefit investasi perusahaan mitra.',
};

/**
 * Thin route pendaftaran & verifikasi karyawan (PB-06).
 * Seluruh logika bisnis, formulir, dan validasi didelegasikan ke modules/auth.
 */
export default function KaryawanRegistrationPage() {
  return <KaryawanRegistrationView />;
}
