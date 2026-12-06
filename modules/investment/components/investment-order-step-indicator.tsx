'use client';

import { INVESTMENT_ORDER_COPY as C } from '../constants/investment-order';

interface InvestmentOrderStepIndicatorProps {
  /** 1 = Produk, 2 = Refleksi, 3 = Konfirmasi, 4 = Pesanan */
  currentStep: 1 | 2 | 3 | 4;
}

/** Indikator 4 langkah PB-29 sesuai wf29 & mo29. */
export function InvestmentOrderStepIndicator({
  currentStep,
}: InvestmentOrderStepIndicatorProps) {
  return (
    <ol
      className="mt-5 flex items-center gap-2 text-xs font-semibold"
      aria-label="Langkah pemesanan produk investasi"
    >
      {C.stepLabels.map((label, idx) => {
        const stepNum = idx + 1;
        const isCurrent = stepNum === currentStep;
        const isDone = stepNum < currentStep;
        return (
          <li
            key={label}
            className={`flex items-center gap-2 ${idx > 0 ? 'flex-1' : ''}`}
            aria-current={isCurrent ? 'step' : undefined}
          >
            {idx > 0 && (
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
                {stepNum}
              </span>
              <span className={isCurrent ? '' : 'hidden sm:inline'}>{label}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
