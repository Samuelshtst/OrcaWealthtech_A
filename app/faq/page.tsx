import type { Metadata } from 'next';
import { BrandFaqView } from '@/modules/landing_page/views/legal-pages';

export const metadata: Metadata = {
  title: 'FAQ Brand Guidelines | Orca Wealthtech',
  description:
    'Pertanyaan umum seputar identitas brand, warna, tipografi, logo, dan elemen grafis Orca Wealthtech.',
};

export default function FaqPage() {
  return <BrandFaqView />;
}
