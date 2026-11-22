import type { Metadata } from 'next';
import { IndividuRegistrationView } from '@/modules/auth';

export const metadata: Metadata = {
  title: 'Pendaftaran Customer Individu | Orca Wealthtech',
  description:
    'Buat akun Customer Individu Orca Wealthtech secara mandiri tanpa afiliasi atau kode perusahaan.',
};

/**
 * Thin route pendaftaran Customer Individu (PB-08).
 * Seluruh logika bisnis, formulir, dan validasi didelegasikan ke modules/auth.
 */
export default function IndividuRegistrationPage() {
  return <IndividuRegistrationView />;
}
