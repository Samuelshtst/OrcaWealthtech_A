'use client';

import { INVESTOR_ACCOUNT_COPY as C } from '../constants/investor-account';

interface InvestorAccountStepIndicatorProps {
  /** 0 = Syarat KYC, 1 = Pilih Alur, 2 = Status */
  activeStep: 0 | 1 | 2;
}

/** Indikator 3 langkah PB-28 sesuai wf28 & mo28. */
export function InvestorAccountStepIndicator({
  activeStep,
}: InvestorAccountStepIndicatorProps) {
  return (
    <ol
      className="mt-5 flex items-center gap-2 text-xs font-semibold"
      aria-label="Langkah pembukaan dan pengaitan akun investor"
    >
      {C.stepLabels.map((label, index) => {
        const isCurrent = index === activeStep;
        const isDone = index < activeStep;
        return (
          <li
            key={label}
            className={`flex items-center gap-2 ${index > 0 ? 'flex-1' : ''}`}
            aria-current={isCurrent ? 'step' : undefined}
          >
            {index > 0 && (
              <span
                className={`h-px flex-1 ${isDone || isCurrent ? 'bg-orca-accent' : 'bg-orca-border'}`}
                aria-hidden="true"
              />
            )}
            <span
              className={`inline-flex items-center gap-2 ${
                isCurrent ? 'text-orca-ink-heading' : 'text-orca-ink-muted'
              }`}
            >
              <span
                className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full tabular-nums ${
                  isCurrent
                    ? 'bg-orca-primary text-white'
                    : isDone
                      ? 'bg-orca-accent text-orca-primary'
                      : 'bg-orca-border-subtle text-orca-ink-muted'
                }`}
              >
                {index + 1}
              </span>
              <span className={isCurrent ? '' : 'hidden sm:inline'}>{label}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
