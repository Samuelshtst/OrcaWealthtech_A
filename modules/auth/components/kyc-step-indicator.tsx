'use client';

import * as React from 'react';
import { KYC_COPY as M } from '../constants/kyc';

export type KycWizardStep = 1 | 2 | 3;

interface KycStepIndicatorProps {
  activeStep: KycWizardStep;
}

/** Indikator 3 langkah verifikasi KYC sesuai wf27 & mo27: 1 Informasi — 2 Data & Dokumen — 3 Status. */
export function KycStepIndicator({ activeStep }: KycStepIndicatorProps) {
  return (
    <ol
      className="mt-5 flex flex-wrap items-center gap-2 text-xs font-semibold"
      aria-label="Langkah verifikasi"
    >
      {M.stepLabels.map((label, idx) => {
        const stepNum = (idx + 1) as KycWizardStep;
        const isCurrent = stepNum === activeStep;
        const isDone = stepNum < activeStep;
        return (
          <li key={label} className="flex items-center gap-1.5">
            <span
              className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                isCurrent
                  ? 'bg-orca-primary text-white'
                  : isDone
                    ? 'bg-orca-accent text-orca-primary'
                    : 'bg-orca-border-subtle text-orca-ink-muted'
              }`}
            >
              {stepNum}
            </span>
            <span className={isCurrent ? 'font-bold text-orca-ink-heading' : 'text-orca-ink-muted'}>
              {label}
            </span>
            {stepNum < 3 && (
              <span className="mx-1 text-orca-border" aria-hidden="true">
                —
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
