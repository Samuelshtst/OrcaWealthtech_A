import type { Metadata } from 'next';
import { PrototypeBanner } from '@/shared/components/brand/prototype-banner';
import { isPrototypeModeEnabled } from '@/shared/lib/prototype-mode';
import './globals.css';

export const metadata: Metadata = {
  title: 'Orca Wealthtech | Platform Kesejahteraan Finansial B2B2C',
  description:
    'Menjembatani perusahaan mitra, karyawan, dan investor individu dalam membangun kesejahteraan finansial jangka panjang melalui investasi otomatis dan pengelolaan portofolio terukur.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isPrototype = isPrototypeModeEnabled();

  return (
    <html lang="id">
      <body
        data-prototype-mode={isPrototype ? 'true' : undefined}
        className="min-h-screen bg-orca-surface-canvas text-orca-ink-body antialiased"
      >
        <PrototypeBanner />
        {children}
      </body>
    </html>
  );
}

