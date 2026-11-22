import type { Metadata } from 'next';
import { AccountTypeSelectionView } from '@/modules/auth';

export const metadata: Metadata = {
  title: 'Pilih Jenis Akun | Orca Wealthtech',
  description:
    'Pilih jenis akun Karyawan, Perusahaan, atau Customer Individu untuk mendapatkan hak akses yang tepat.',
};

interface AccountTypePageProps {
  searchParams?: { type?: string; error?: string };
}

export default function AccountTypePage({ searchParams }: AccountTypePageProps) {
  return <AccountTypeSelectionView initialType={searchParams?.type} />;
}
