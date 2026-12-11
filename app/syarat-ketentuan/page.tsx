import type { Metadata } from 'next';
import { SyaratKetentuanView } from '@/modules/landing_page/views/legal-pages';

export const metadata: Metadata = {
  title: 'Syarat & Ketentuan | Orca Wealthtech',
  description:
    'Syarat dan Ketentuan penggunaan platform financial wellness dan investasi auto-payroll Orca Wealthtech.',
};

export default function SyaratKetentuanPage() {
  return <SyaratKetentuanView />;
}
