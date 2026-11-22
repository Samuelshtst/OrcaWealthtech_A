import type { Metadata } from 'next';
import { PerusahaanRegistrationView } from '@/modules/auth';

export const metadata: Metadata = {
  title: 'Pendaftaran Perusahaan | Orca Wealthtech',
  description:
    'Daftarkan badan usaha dan kontak perwakilan perusahaan Anda untuk mengajukan program kesejahteraan finansial karyawan Orca.',
};

/**
 * Thin route pendaftaran perusahaan (PB-07).
 * Seluruh logika bisnis, formulir, dan validasi didelegasikan ke modules/auth.
 */
export default function PerusahaanRegistrationPage() {
  return <PerusahaanRegistrationView />;
}
