import type { Metadata } from 'next';
import { KebijakanPrivasiView } from '@/modules/landing_page/views/legal-pages';

export const metadata: Metadata = {
  title: 'Kebijakan Privasi | Orca Wealthtech',
  description:
    'Kebijakan Privasi Orca Wealthtech mengenai pengumpulan, penggunaan, keamanan, dan hak subjek data pribadi sesuai UU PDP.',
};

export default function KebijakanPrivasiPage() {
  return <KebijakanPrivasiView />;
}
