import * as React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Info,
  Loader2,
  Ticket,
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { KARYAWAN_METHOD_TABS } from '../constants/karyawan';
import type { KaryawanVerificationMethod } from '../types/karyawan';

interface KaryawanVerificationFormProps {
  method: KaryawanVerificationMethod;
  value: string;
  fieldError: string | null;
  isSubmitting: boolean;
  isDone: boolean;
  onMethodChange: (method: KaryawanVerificationMethod) => void;
  onValueChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onBack: () => void;
  inputRef?: React.RefObject<HTMLInputElement>;
}

export function KaryawanVerificationForm({
  method,
  value,
  fieldError,
  isSubmitting,
  isDone,
  onMethodChange,
  onValueChange,
  onSubmit,
  onBack,
  inputRef,
}: KaryawanVerificationFormProps) {
  const currentTab =
    KARYAWAN_METHOD_TABS.find((t) => t.id === method) ?? KARYAWAN_METHOD_TABS[0];
  const isInputDisabled = isSubmitting || isDone;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {/* Tab Navigasi Metode Identifikasi */}
      <div
        role="tablist"
        aria-label="Metode identifikasi"
        className="grid grid-cols-2 gap-1 rounded-xl bg-[#F1F5F9] p-1.5"
      >
        {KARYAWAN_METHOD_TABS.map((tab) => {
          const isSelected = method === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={isSelected}
              disabled={isInputDisabled}
              onClick={() => onMethodChange(tab.id)}
              className={cn(
                'flex min-h-[48px] items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold transition-all',
                'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#48CFCB]/25',
                isSelected
                  ? 'border-2 border-[#48CFCB] bg-white text-[#0B192C] shadow-sm'
                  : 'border-2 border-transparent text-[#64748B] hover:text-[#0B192C] disabled:opacity-60'
              )}
            >
              {tab.id === 'company_identifier' ? (
                <Building2 className="h-4 w-4 shrink-0" strokeWidth={2} />
              ) : (
                <Ticket className="h-4 w-4 shrink-0" strokeWidth={2} />
              )}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Input Field dengan Touch Target min-h-[48px] */}
      <div>
        <label
          htmlFor="karyawan-identifier-input"
          className="block text-sm font-semibold text-[#0F172A]"
        >
          {currentTab.label} <span className="text-[#EF4444]">*</span>
        </label>
        <div
          className={cn(
            'mt-2 flex min-h-[48px] items-center gap-3 rounded-xl border-[1.5px] px-4 transition-all',
            isInputDisabled ? 'bg-[#F1F5F9]' : 'bg-white',
            fieldError
              ? 'border-[#EF4444] ring-4 ring-[#EF4444]/15'
              : 'border-[#CBD5E1] focus-within:border-[#48CFCB] focus-within:ring-4 focus-within:ring-[#48CFCB]/25'
          )}
        >
          {method === 'company_identifier' ? (
            <Building2 className="h-5 w-5 shrink-0 text-[#64748B]" strokeWidth={2} />
          ) : (
            <Ticket className="h-5 w-5 shrink-0 text-[#64748B]" strokeWidth={2} />
          )}
          <input
            ref={inputRef}
            id="karyawan-identifier-input"
            type="text"
            value={value}
            disabled={isInputDisabled}
            placeholder={currentTab.placeholder}
            autoComplete="off"
            aria-invalid={Boolean(fieldError)}
            aria-describedby={
              fieldError ? 'karyawan-input-error' : 'karyawan-input-help'
            }
            onChange={(e) => onValueChange(e.target.value)}
            className="min-h-[48px] w-full flex-1 bg-transparent text-base text-[#0F172A] outline-none placeholder:text-[#94A3B8] disabled:cursor-not-allowed"
          />
        </div>

        {fieldError ? (
          <p
            id="karyawan-input-error"
            role="alert"
            className="mt-1.5 flex items-start gap-1.5 text-xs font-medium leading-4 text-[#EF4444]"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span>{fieldError}</span>
          </p>
        ) : (
          <p
            id="karyawan-input-help"
            className="mt-1.5 text-xs leading-4 text-[#64748B]"
          >
            {currentTab.helpText}
          </p>
        )}
      </div>

      {/* Info Callout */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] p-3 text-xs leading-5 text-[#0369A1]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" strokeWidth={2} />
        <span>Akun Anda terhubung setelah verifikasi berhasil.</span>
      </div>

      {/* Tombol Aksi Verifikasi */}
      <button
        id="submit-karyawan-btn"
        type="submit"
        disabled={isInputDisabled}
        className={cn(
          'flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#0B192C] bg-[#0B192C] px-6 font-heading text-base font-semibold text-white transition-all',
          'hover:bg-[#162B47] hover:border-[#162B47]',
          'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#48CFCB]/25',
          'disabled:cursor-not-allowed disabled:border-[#CBD5E1] disabled:bg-[#CBD5E1] disabled:text-[#64748B]'
        )}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin text-white" strokeWidth={2} />
            <span>Memverifikasi...</span>
          </>
        ) : isDone ? (
          <>
            <CheckCircle2 className="h-5 w-5 text-white" strokeWidth={2} />
            <span>Akun Terhubung</span>
          </>
        ) : (
          <span>Hubungkan Akun</span>
        )}
      </button>

      {/* Tombol Ubah Jenis Akun */}
      <div className="pt-1">
        <button
          type="button"
          onClick={onBack}
          disabled={isSubmitting}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-[#1A5F7A] transition hover:text-[#0B192C] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#48CFCB]/25 disabled:opacity-60"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} />
          <span>Ubah Jenis Akun</span>
        </button>
      </div>
    </form>
  );
}
