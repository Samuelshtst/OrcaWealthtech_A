import type { Metadata } from 'next';
import { RegisterPageView } from '@/modules/auth';

export const metadata: Metadata = {
  title: 'Buat Akun | Orca Wealthtech',
  description:
    'Daftar akun Orca Wealthtech sebagai Karyawan, Perusahaan, atau Customer Individu.',
};

export default function RegisterPage() {
  return <RegisterPageView />;
}
