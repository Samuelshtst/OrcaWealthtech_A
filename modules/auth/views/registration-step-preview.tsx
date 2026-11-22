'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { AuthShell } from '../components/auth-shell';
import { getAccountTypeOption } from '../constants/account-types';
import type { AccountType } from '../types/register';

interface RegistrationStepPreviewProps {
  accountType: AccountType;
  stepCode: 'PB-06' | 'PB-07' | 'PB-08';
  title: string;
  description: string;
  nextStepRequirement: string;
}

export function RegistrationStepPreview({
  accountType,
  stepCode,
  title,
  description,
  nextStepRequirement,
}: RegistrationStepPreviewProps) {
  const option = getAccountTypeOption(accountType);
  const Icon = option.icon;

  return (
    <AuthShell
      heading="Pendaftaran akun selangkah lebih dekat."
      description="Lengkapi persyaratan pendaftaran sesuai jenis akun yang Anda pilih."
    >
      <div className="space-y-6">
        <div>
          <Link
            href="/daftar/jenis-akun"
            className="mb-4 inline-flex min-h-[48px] items-center gap-2 text-sm font-semibold text-orca-secondary transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            Ubah Jenis Akun
          </Link>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#E0F2FE] px-3 py-1 text-xs font-semibold text-[#0369A1]">
              {stepCode}
            </span>
            <span className="text-xs text-orca-ink-muted">Tahap Lanjutan</span>
          </div>
          <h2 className="mt-2 font-heading text-xl font-bold leading-7 text-orca-ink-heading sm:text-2xl sm:leading-8">
            {title}
          </h2>
          <p className="mt-1 text-sm text-orca-ink-body">{description}</p>
        </div>

        <div className="flex items-start gap-4 rounded-2xl border border-orca-border bg-orca-surface-muted/50 p-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-orca-primary text-white">
            <Icon className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-heading text-base font-semibold text-orca-ink-heading">
              Jenis Akun: {option.label}
            </h3>
            <p className="mt-1 text-sm text-orca-ink-body">{option.description}</p>
            <p className="mt-2 text-xs font-medium text-orca-secondary">
              Persyaratan: {nextStepRequirement}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-[#10B981]" strokeWidth={2} />
          <h4 className="mt-2 font-heading text-base font-semibold text-[#0F172A]">
            Pilihan Jenis Akun Terverifikasi
          </h4>
          <p className="mt-1 text-sm text-[#475569]">
            Formulir pendaftaran {option.label} ({stepCode}) sedang disiapkan untuk tahap berikutnya.
          </p>
          <div className="mt-6">
            <Link
              href="/register"
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0B192C] px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-[#162B47] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#48CFCB]/25"
            >
              Lanjutkan ke Formulir Pendaftaran Terpadu (PB-04)
            </Link>
          </div>
        </div>
      </div>
    </AuthShell>
  );
}
