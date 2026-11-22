import * as React from 'react';
import { Building2, CheckCircle2, Clock } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import type { KaryawanMembershipStatus } from '../types/karyawan';

interface KaryawanMembershipCardProps {
  companyName: string | null;
  membershipStatus: KaryawanMembershipStatus | null;
  isLoading?: boolean;
  isEmpty?: boolean;
  onFocusForm?: () => void;
  className?: string;
}

export function KaryawanMembershipCard({
  companyName,
  membershipStatus,
  isLoading = false,
  isEmpty = false,
  onFocusForm,
  className,
}: KaryawanMembershipCardProps) {
  if (isLoading) {
    return (
      <div
        className={cn(
          'h-[104px] w-full animate-pulse rounded-2xl bg-[#E2E8F0]',
          className
        )}
        aria-hidden="true"
      />
    );
  }

  if (isEmpty || (!companyName && !membershipStatus)) {
    return (
      <div
        className={cn(
          'rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center',
          className
        )}
      >
        <Building2
          className="mx-auto h-6 w-6 text-[#1A5F7A]"
          strokeWidth={2}
          aria-hidden="true"
        />
        <h3 className="mt-2 font-heading text-lg font-semibold leading-6 text-[#0F172A]">
          Belum ada perusahaan terhubung
        </h3>
        <p className="mt-1 text-sm text-[#475569]">
          Masukkan identitas atau kode undangan untuk memulai.
        </p>
        {onFocusForm && (
          <button
            type="button"
            onClick={onFocusForm}
            className="mt-4 inline-flex min-h-[48px] items-center justify-center rounded-xl border-[1.5px] border-[#CBD5E1] bg-white px-6 font-heading text-sm font-semibold text-[#0B192C] transition hover:border-[#0B192C] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#48CFCB]/25"
          >
            Isi Formulir
          </button>
        )}
      </div>
    );
  }

  const isUnavailable = membershipStatus === 'unavailable';
  const isPending = membershipStatus === 'pending_verification';

  return (
    <div
      className={cn(
        'rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-left',
        className
      )}
    >
      <h3 className="font-heading text-lg font-semibold leading-6 text-[#0F172A]">
        Status Keanggotaan
      </h3>
      <p className="mt-2 text-sm text-[#334155]">
        <span className="text-[#64748B]">Perusahaan:</span>{' '}
        <b className="font-semibold text-[#0F172A]">{companyName ?? '-'}</b>
      </p>
      <div className="mt-1 flex items-center gap-2 text-sm text-[#334155]">
        <span className="text-[#64748B]">Status:</span>
        {isUnavailable ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFBEB] px-3 py-1 text-xs font-semibold text-[#B45309]">
            <Clock className="h-3.5 w-3.5 text-[#F59E0B]" strokeWidth={2} />
            Belum Tersedia
          </span>
        ) : isPending ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1D4ED8]">
            <Clock className="h-3.5 w-3.5 text-[#3B82F6]" strokeWidth={2} />
            Menunggu Verifikasi
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#065F46]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={2} />
            Aktif
          </span>
        )}
      </div>
    </div>
  );
}
