import * as React from 'react';
import { ShieldAlert } from 'lucide-react';
import { cn } from '@/shared/lib/utils';

export interface DummyDataDisclaimerProps {
  /** Konteks spesifik formulir (opsional) untuk memperjelas jenis data dummy yang disarankan. */
  context?: 'auth' | 'kyc' | 'bank' | 'general';
  className?: string;
}

const CONTEXT_EXAMPLES: Record<NonNullable<DummyDataDisclaimerProps['context']>, string> = {
  auth: 'Gunakan email pengujian dan kata sandi khusus simulasi (jangan gunakan password akun pribadi atau perbankan asli Anda).',
  kyc: 'Gunakan 16 digit angka NIK fiktif dan gambar/sampel dokumen simulasi (jangan mengunggah foto KTP asli Anda).',
  bank: 'Gunakan nomor rekening fiktif 8–20 digit untuk simulasi (jangan memasukkan nomor rekening bank pribadi asli Anda).',
  general: 'Gunakan seluruhnya data fiktif/dummy selama pengujian fitur.',
};

/**
 * Komponen peringatan perlindungan data pribadi pada formulir sensitif
 * (Register, Verifikasi KYC PB-27, dan Rekening Bank Utama PB-30).
 */
export function DummyDataDisclaimer({
  context = 'general',
  className,
}: DummyDataDisclaimerProps) {
  return (
    <div
      role="note"
      aria-label="Peringatan penggunaan data simulasi"
      className={cn(
        'rounded-orca-btn border border-orca-status-warning bg-orca-status-warning-bg p-4 text-xs leading-5 text-orca-ink-body',
        className
      )}
    >
      <div className="flex items-start gap-3">
        <ShieldAlert
          className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-warning"
          strokeWidth={2}
          aria-hidden="true"
        />
        <div className="space-y-1">
          <p className="font-heading text-sm font-semibold text-orca-ink-heading">
            Peringatan Perlindungan Data Pribadi (Gunakan Data Dummy)
          </p>
          <p>
            Demi keamanan privasi Anda pada lingkungan simulasi ini,{' '}
            <strong className="font-semibold text-orca-ink-heading">
              mohon tidak menggunakan NIK, foto KTP, nomor rekening bank, maupun kata sandi
              (password) asli
            </strong>
            . {CONTEXT_EXAMPLES[context]}
          </p>
        </div>
      </div>
    </div>
  );
}
