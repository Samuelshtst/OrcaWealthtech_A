'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { checkIndividualServiceAccessAction } from '../actions/individu-action';
import { INDIVIDU_MESSAGES as M } from '../constants/individu';
import { ACCOUNT_STATUS_LABELS } from '../constants/register';
import type {
  IndividuRegistrationSuccess,
  ServiceAccessCheckResult,
} from '../types/individu';

interface IndividuSuccessViewProps {
  data: IndividuRegistrationSuccess;
}

export function IndividuSuccessView({ data }: IndividuSuccessViewProps) {
  const [restrictedNotice, setRestrictedNotice] =
    React.useState<ServiceAccessCheckResult | null>(null);
  const [isCheckingAccess, setIsCheckingAccess] = React.useState(false);

  const handleOpenPartnerService = async () => {
    if (isCheckingAccess) return;
    setIsCheckingAccess(true);
    try {
      const result = await checkIndividualServiceAccessAction({
        serviceKey: 'partner_payroll_benefit',
      });
      if (!result.allowed) {
        setRestrictedNotice(result);
      }
    } catch {
      setRestrictedNotice({
        allowed: false,
        serviceKey: 'partner_payroll_benefit',
        title: M.restrictedHeading,
        message: M.restrictedMessage,
      });
    } finally {
      setIsCheckingAccess(false);
    }
  };

  // Layar Batasan Akses (AC-03 / EF-04)
  if (restrictedNotice) {
    return (
      <div>
        <div className="text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-orca-status-warning-bg">
            <AlertTriangle
              className="h-6 w-6 text-orca-status-warning"
              strokeWidth={2}
              aria-hidden="true"
            />
          </span>
          <h2 className="mt-4 font-heading text-[20px] font-bold leading-7 tracking-[-0.01em] text-orca-ink-heading sm:text-[24px] sm:leading-8">
            {restrictedNotice.title}
          </h2>
        </div>

        <p
          role="alert"
          className="mt-4 rounded-xl border border-orca-status-warning bg-orca-status-warning-bg p-4 text-sm leading-5 text-orca-ink-body"
        >
          {restrictedNotice.message}
        </p>

        <button
          type="button"
          onClick={() => setRestrictedNotice(null)}
          className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn border-[1.5px] border-orca-primary bg-orca-primary px-6 font-heading text-base font-semibold text-white transition-all hover:border-orca-primary-hover hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          Kembali
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-orca-status-success-bg">
          <CheckCircle2
            className="h-6 w-6 text-orca-status-success"
            strokeWidth={2}
            aria-hidden="true"
          />
        </span>

        <h2 className="mt-4 font-heading text-[20px] font-bold leading-7 tracking-[-0.01em] text-orca-ink-heading sm:text-[24px] sm:leading-8">
          {M.successHeading}
        </h2>

        <span className="mt-3 inline-flex items-center gap-1.5 rounded-orca-pill bg-orca-status-warning-bg px-3 py-1 text-xs font-semibold text-orca-ink-body">
          <Clock
            className="h-4 w-4 text-orca-status-warning"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>{ACCOUNT_STATUS_LABELS[data.accountStatus]}</span>
        </span>

        <p className="mt-3 text-sm leading-5 text-orca-ink-body">
          {data.message}
        </p>
      </div>

      {/* Ringkasan Akun */}
      <div className="mt-6 rounded-orca-card border border-orca-border-subtle bg-orca-surface-canvas p-4 text-sm">
        <h3 className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
          Ringkasan Akun
        </h3>
        <dl className="mt-3 space-y-1.5">
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-orca-ink-muted">Nama</dt>
            <dd className="font-semibold text-orca-ink-heading">
              {data.fullName}
            </dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-orca-ink-muted">Email</dt>
            <dd className="font-medium text-orca-ink-heading">{data.email}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-orca-ink-muted">Jenis akun</dt>
            <dd className="font-medium text-orca-ink-body">
              Customer Individu
            </dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-orca-ink-muted">Afiliasi</dt>
            <dd className="font-medium text-orca-ink-body">
              Mandiri (tanpa perusahaan)
            </dd>
          </div>
        </dl>
      </div>

      {/* Navigasi & Uji Batasan Layanan Mitra */}
      <div className="mt-6 flex flex-col gap-3">
        <Link
          href="/login"
          className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn border-[1.5px] border-orca-primary bg-orca-primary px-6 font-heading text-base font-semibold text-white transition-all hover:border-orca-primary-hover hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          Masuk
        </Link>

        <button
          type="button"
          disabled={isCheckingAccess}
          onClick={handleOpenPartnerService}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-6 font-heading text-sm font-semibold text-orca-primary transition-all hover:border-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:text-orca-ink-muted"
        >
          {isCheckingAccess ? (
            <>
              <Loader2
                className="h-4 w-4 animate-spin"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Memeriksa Akses...</span>
            </>
          ) : (
            <span>Buka Layanan Mitra</span>
          )}
        </button>
      </div>
    </div>
  );
}
