'use client';

import * as React from 'react';
import { Info, Users } from 'lucide-react';
import type { AccountTypeOption } from '../constants/account-types';

interface AccountTypeSummaryProps {
  selectedOption: AccountTypeOption | null;
  onFocusOptions?: () => void;
}

/** Komponen Ringkasan Pilihan PB-05 sesuai mo5-pemilihan-dan-validasi-jenis-akun.html */
export function AccountTypeSummary({ selectedOption, onFocusOptions }: AccountTypeSummaryProps) {
  if (!selectedOption) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm text-[#64748B]">
        <div className="flex items-center justify-between">
          <span>Belum ada jenis akun dipilih. Pilih salah satu untuk melihat ringkasannya.</span>
          {onFocusOptions && (
            <button
              type="button"
              onClick={onFocusOptions}
              className="text-xs font-semibold text-orca-secondary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
            >
              Pilih Jenis Akun
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
      <h3 className="font-heading text-[18px] font-semibold leading-6 text-[#0F172A]">
        Ringkasan Pilihan
      </h3>
      <p className="mt-2 text-sm text-[#334155]">
        <span className="text-[#64748B]">Jenis akun:</span>{' '}
        <b className="text-[#0F172A]">{selectedOption.label}</b>
      </p>
      <p className="mt-1 text-sm text-[#334155]">
        <span className="text-[#64748B]">Syarat awal:</span> {selectedOption.requirement}
      </p>
      <div className="mt-3 flex items-start gap-2 rounded-lg bg-[#F0F9FF] p-3 text-xs leading-4 text-[#0284C7]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" strokeWidth={2} aria-hidden="true" />
        <span>Memilih jenis akun belum membuat akun Anda.</span>
      </div>
    </div>
  );
}
