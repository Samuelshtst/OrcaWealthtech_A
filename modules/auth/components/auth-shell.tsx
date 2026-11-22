import * as React from 'react';
import { ShieldCheck } from 'lucide-react';
import { OrcaLogo } from '@/shared/components/brand/orca-logo';
import { cn } from '@/shared/lib/utils';

interface AuthShellProps {
  children: React.ReactNode;
  heading?: string;
  description?: string;
  securityNote?: string;
  cardClassName?: string;
}

/** Ilustrasi isometrik pertumbuhan aset (mo2-login.html & mo4-register.html). */
function AuthIllustration() {
  return (
    <svg
      viewBox="0 0 400 340"
      className="mb-10 w-full max-w-[400px]"
      role="img"
      aria-label="Ilustrasi pertumbuhan aset digital"
    >
      <polygon points="200,150 370,235 200,320 30,235" fill="#1A5F7A" fillOpacity=".3" stroke="#48CFCB" strokeOpacity=".5" />
      <polygon points="110,160 150,180 110,200 70,180" fill="#FFF" />
      <polygon points="70,180 110,200 110,260 70,240" fill="#1A5F7A" />
      <polygon points="110,200 150,180 150,240 110,260" fill="#48CFCB" fillOpacity=".6" />
      <polygon points="200,95 240,115 200,135 160,115" fill="#FFF" />
      <polygon points="160,115 200,135 200,235 160,215" fill="#1A5F7A" />
      <polygon points="200,135 240,115 240,215 200,235" fill="#48CFCB" fillOpacity=".6" />
      <polygon points="290,20 330,40 290,60 250,40" fill="#FFF" />
      <polygon points="250,40 290,60 290,210 250,190" fill="#1A5F7A" />
      <polygon points="290,60 330,40 330,190 290,210" fill="#48CFCB" fillOpacity=".6" />
      <circle cx="60" cy="110" r="6" fill="#48CFCB" />
      <circle cx="350" cy="110" r="4" fill="#FFF" fillOpacity=".8" />
    </svg>
  );
}

/** Layout Pola A: panel info kiri #0B192C (desktop) + kartu formulir kanan. */
export function AuthShell({
  children,
  heading = 'Mulai perjalanan finansial Anda bersama Orca.',
  description = 'Pilih jenis akun, lengkapi data, dan mulai kelola kesejahteraan finansial dengan lebih tenang.',
  securityNote = 'Kata sandi Anda tidak pernah disimpan sebagai teks biasa',
  cardClassName,
}: AuthShellProps) {
  return (
    <main className="min-h-screen bg-orca-surface-canvas lg:grid lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-orca-primary p-12 text-white lg:flex">
        <OrcaLogo variant="dark" href="/" />
        <div className="max-w-[480px]">
          <AuthIllustration />
          <h2 className="font-heading text-[36px] font-bold leading-[44px] tracking-[-0.02em] text-white">
            {heading}
          </h2>
          <p className="mt-4 text-base leading-6 text-white/80">{description}</p>
        </div>
        <div className="flex items-center justify-between gap-4 text-xs text-white/70">
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-orca-accent" strokeWidth={2} aria-hidden="true" />
            {securityNote}
          </span>
          <span>© 2026 Orca Wealthtech</span>
        </div>
      </aside>

      <section className="flex min-h-screen items-center justify-center p-4 sm:p-6 lg:p-8">
        <div
          className={cn(
            'w-full max-w-[560px] rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 shadow-orca-card lg:p-8',
            cardClassName
          )}
        >
          <div className="mb-6 lg:hidden">
            <OrcaLogo href="/" />
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}
