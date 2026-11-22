import type { Metadata } from 'next';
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
  return (
    <html lang="id">
      <body className="min-h-screen bg-orca-surface-canvas text-orca-ink-body antialiased">
        {children}
      </body>
    </html>
  );
}

