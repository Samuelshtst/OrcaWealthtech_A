'use client';

import * as React from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { KYC_COPY as M } from '../constants/kyc';

interface KycInfoConsentCardProps {
  partnerName: string;
  consentAccepted: boolean;
  onConsentChange: (checked: boolean) => void;
  consentError?: string | null;
  onContinue: () => void;
  backHref: string;
  hasExistingSubmission: boolean;
  onViewStatus?: () => void;
}

/**
 * Langkah 1 PB-27 (Informasi dan Persetujuan Data Identitas) sesuai wf27 & mo27.
 * Tombol Lanjutkan dinonaktifkan sampai pengguna menyetujui secara eksplisit (AC-1 / A).
 */
export function KycInfoConsentCard({
  partnerName,
  consentAccepted,
  onConsentChange,
  consentError,
  onContinue,
  backHref,
  hasExistingSubmission,
  onViewStatus,
}: KycInfoConsentCardProps) {
  return (
    <Card className="p-5 lg:p-8">
      <h2 className="font-heading text-xl font-bold text-orca-ink-heading">
        {M.infoTitle}
      </h2>
      <p className="mt-2 text-sm text-orca-ink-body">{M.infoIntro}</p>
      <p className="mt-3 text-sm leading-relaxed text-orca-ink-body">
        Tujuan: memastikan identitas Anda diverifikasi melalui{' '}
        <strong className="font-semibold text-orca-ink-heading">{partnerName}</strong> sesuai
        ketentuan yang berlaku.
      </p>

      <div className="mt-5 rounded-orca-btn bg-orca-surface-muted p-4 text-sm text-orca-ink-body">
        <p className="font-semibold text-orca-ink-heading">{M.infoDataHeading}</p>
        <ul className="mt-2 list-inside list-disc space-y-1 text-orca-ink-muted">
          {M.infoDataItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <label
        className={`mt-5 flex min-h-[48px] cursor-pointer items-start gap-3 rounded-orca-btn border p-4 transition-colors ${
          consentError
            ? 'border-orca-status-error bg-orca-status-error-bg'
            : 'border-orca-border-subtle bg-white hover:border-orca-secondary'
        }`}
      >
        <input
          type="checkbox"
          checked={consentAccepted}
          onChange={(e) => onConsentChange(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 rounded accent-orca-primary"
        />
        <span className="text-sm text-orca-ink-heading">{M.consentLabel}</span>
      </label>

      {consentError && (
        <p className="mt-2 text-xs font-medium text-orca-status-error" role="alert">
          {consentError}
        </p>
      )}

      <p className="mt-5 flex items-center gap-2 text-xs text-orca-ink-muted">
        <ShieldCheck
          className="h-4 w-4 shrink-0 text-orca-status-info"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span>{M.privacyNote}</span>
      </p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button
          type="button"
          className="sm:min-w-[160px]"
          disabled={!consentAccepted}
          onClick={onContinue}
        >
          {M.continueButton}
        </Button>

        {hasExistingSubmission && onViewStatus ? (
          <Button
            type="button"
            variant="secondary"
            className="sm:min-w-[160px]"
            onClick={onViewStatus}
          >
            Lihat Status KYC
          </Button>
        ) : (
          <Link
            href={backHref}
            className="inline-flex min-h-[48px] items-center justify-center rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-base font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:min-w-[160px]"
          >
            {M.backButton}
          </Link>
        )}
      </div>
    </Card>
  );
}
