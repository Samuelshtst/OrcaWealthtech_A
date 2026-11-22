'use client';

import * as React from 'react';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import type { AccountTypeOption } from '../constants/account-types';

interface AccountTypeCardProps {
  option: AccountTypeOption;
  selected: boolean;
  hasError?: boolean;
  disabled?: boolean;
  tabbable?: boolean;
  onSelect: () => void;
  onKeyDown: (event: React.KeyboardEvent) => void;
  cardRef?: (node: HTMLButtonElement | null) => void;
}

/** Kartu pilihan jenis akun interaktif sesuai standar mo5-pemilihan-dan-validasi-jenis-akun.html */
export function AccountTypeCard({
  option,
  selected,
  hasError,
  disabled,
  tabbable,
  onSelect,
  onKeyDown,
  cardRef,
}: AccountTypeCardProps) {
  const Icon = option.icon;

  return (
    <button
      ref={cardRef}
      type="button"
      role="radio"
      aria-checked={selected}
      tabIndex={tabbable ? 0 : -1}
      disabled={disabled}
      onClick={onSelect}
      onKeyDown={onKeyDown}
      className={cn(
        'group relative flex min-h-[48px] w-full items-start gap-3 rounded-2xl p-4 text-left transition-all',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#48CFCB]/25',
        disabled && 'cursor-not-allowed opacity-60',
        selected
          ? 'border-2 border-[#48CFCB] bg-[#48CFCB]/10 ring-1 ring-[#48CFCB]/50'
          : cn(
              'border-[1.5px] bg-white hover:border-[#48CFCB]/60 hover:bg-[#F8FAFC]',
              hasError ? 'border-[#EF4444]' : 'border-[#CBD5E1]'
            )
      )}
    >
      <span
        className={cn(
          'grid h-12 w-12 shrink-0 place-items-center rounded-xl transition-colors',
          selected ? 'bg-[#0B192C] text-white' : 'bg-[#F1F5F9] text-[#1A5F7A] group-hover:bg-[#E2E8F0]'
        )}
      >
        <Icon className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block font-heading text-[18px] font-semibold leading-6 text-[#0F172A]">
          {option.label}
        </span>
        <span className="mt-1 block text-sm leading-5 text-[#334155]">
          {option.description}
        </span>
        <span className="mt-2 flex items-start gap-1 text-xs leading-4 text-[#64748B]">
          <KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1A5F7A]" strokeWidth={2} aria-hidden="true" />
          <span>Syarat: {option.requirement}</span>
        </span>
      </span>

      {selected ? (
        <CheckCircle2
          className="h-5 w-5 shrink-0 text-[#10B981]"
          strokeWidth={2}
          aria-hidden="true"
        />
      ) : (
        <span
          aria-hidden="true"
          className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 border-[#CBD5E1] group-hover:border-[#48CFCB]"
        />
      )}
    </button>
  );
}
