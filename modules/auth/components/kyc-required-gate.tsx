'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { Card } from '@/shared/components/ui/card';
import { KYC_COPY as M, KYC_VERIFY_PATH } from '../constants/kyc';
import type { KycStatus } from '../types/kyc';

interface KycRequiredGateProps {
  kycStatus: KycStatus;
  backHref?: string;
  compact?: boolean;
}

/**
 * Komponen gerbang prasyarat KYC (PB-27 AC-4) untuk menahan transaksi investasi
 * apabila status KYC pengguna belum APPROVED.
 */
export function KycRequiredGate({
  kycStatus,
  backHref,
  compact = false,
}: KycRequiredGateProps) {
  if (kycStatus === 'APPROVED') {
    return null;
  }

  if (compact) {
    return (
      <div
        role="alert"
        className="flex flex-col justify-between gap-3 rounded-orca-btn border border-orca-status-warning bg-orca-status-warning-bg p-4 text-sm text-orca-ink-heading sm:flex-row sm:items-center"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-warning"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p className="font-medium">{M.txBlockedMessage}</p>
        </div>
        <Link
          href={KYC_VERIFY_PATH}
          className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-orca-btn bg-orca-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          {M.startVerificationButton}
        </Link>
      </div>
    );
  }

  return (
    <Card className="p-6">
      <div className="flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-orca-status-warning-bg">
          <ShieldCheck
            className="h-6 w-6 text-orca-status-warning"
            strokeWidth={2}
            aria-hidden="true"
          />
        </div>
        <div className="flex-1">
          <h3 className="font-heading text-lg font-bold text-orca-ink-heading">
            {M.txBlockedTitle}
          </h3>
          <p className="mt-1 text-sm text-orca-ink-body">{M.txBlockedMessage}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <Link
          href={KYC_VERIFY_PATH}
          className="inline-flex min-h-[48px] items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-base font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:min-w-[180px]"
        >
          {M.startVerificationButton}
        </Link>
        {backHref && (
          <Link
            href={backHref}
            className="inline-flex min-h-[48px] items-center justify-center rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-base font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:min-w-[140px]"
          >
            {M.backButton}
          </Link>
        )}
      </div>
    </Card>
  );
}
