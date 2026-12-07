import * as React from 'react';
import { FlaskConical } from 'lucide-react';
import { isPrototypeModeEnabled } from '@/shared/lib/prototype-mode';

/**
 * Banner peringatan global yang tampil di bagian paling atas seluruh halaman
 * ketika NEXT_PUBLIC_PROTOTYPE_MODE === "true".
 * Menegaskan bahwa aplikasi merupakan produk prototipe/simulasi pendidikan
 * dan tidak memproses transaksi keuangan nyata.
 */
export function PrototypeBanner() {
  if (!isPrototypeModeEnabled()) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Peringatan mode prototipe pendidikan"
      className="relative z-40 border-b border-orca-status-warning/40 bg-orca-status-warning-bg px-4 py-2.5 text-orca-ink-heading lg:sticky lg:top-0 lg:z-50 lg:flex lg:min-h-[44px] lg:items-center lg:justify-center lg:py-1.5"
    >
      <div className="mx-auto flex max-w-6xl items-start gap-2.5 text-xs leading-5 sm:items-center sm:justify-center">
        <FlaskConical
          className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-warning sm:mt-0"
          strokeWidth={2}
          aria-hidden="true"
        />
        <p className="font-sans text-orca-ink-body">
          <strong className="font-heading font-bold text-orca-ink-heading">
            MODE PROTOTIPE PENDIDIKAN:
          </strong>{' '}
          Aplikasi ini adalah produk simulasi untuk kegiatan akademik dan{' '}
          <strong className="font-semibold text-orca-ink-heading">
            tidak memproses transaksi keuangan atau dana investasi nyata
          </strong>
          .
        </p>
      </div>
    </div>
  );
}
