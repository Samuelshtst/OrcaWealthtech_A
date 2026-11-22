'use client';

import * as React from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { ACCOUNT_TYPE_OPTIONS } from '../constants/account-types';
import type { AccountType } from '../types/register';

interface AccountTypePickerProps {
  value: AccountType | null;
  onChange: (value: AccountType) => void;
  error?: string;
  /** Bertambah setiap galat E1 muncul untuk memindahkan fokus ke kartu pertama. */
  focusSignal?: number;
}

/** Radiogroup tiga kartu jenis akun (Karyawan, Perusahaan, Customer Individu). */
export function AccountTypePicker({ value, onChange, error, focusSignal }: AccountTypePickerProps) {
  const refs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const errorId = 'account-type-error';

  React.useEffect(() => {
    if (focusSignal) refs.current[0]?.focus();
  }, [focusSignal]);

  const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
    const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1;
    const next = (index + step + ACCOUNT_TYPE_OPTIONS.length) % ACCOUNT_TYPE_OPTIONS.length;
    refs.current[next]?.focus();
    onChange(ACCOUNT_TYPE_OPTIONS[next].value);
  };

  return (
    <div>
      <div
        role="radiogroup"
        aria-label="Jenis akun"
        aria-describedby={error ? errorId : undefined}
        className="space-y-3"
      >
        {ACCOUNT_TYPE_OPTIONS.map((option, index) => {
          const selected = value === option.value;
          const Icon = option.icon;
          const tabbable = selected || (value === null && index === 0);
          return (
            <button
              key={option.value}
              ref={(el) => {
                refs.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={tabbable ? 0 : -1}
              onClick={() => onChange(option.value)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={cn(
                'flex min-h-[48px] w-full items-center gap-3 rounded-orca-card p-4 text-left transition-colors hover:bg-orca-surface-canvas focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/45',
                selected
                  ? 'border-2 border-orca-accent bg-orca-surface-canvas'
                  : cn(
                      'border-[1.5px] bg-orca-surface-card',
                      error ? 'border-orca-status-error' : 'border-orca-border'
                    )
              )}
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-orca-surface-muted text-orca-secondary">
                <Icon className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-heading text-lg font-semibold leading-6 text-orca-ink-heading">
                  {option.label}
                </span>
                <span className="block text-sm leading-5 text-orca-ink-body">
                  {option.description}
                </span>
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  'grid h-6 w-6 shrink-0 place-items-center rounded-full border-2',
                  selected ? 'border-orca-accent' : 'border-orca-border'
                )}
              >
                {selected && <span className="h-3 w-3 rounded-full bg-orca-accent" />}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-2 flex items-start gap-1 text-xs leading-4 text-orca-status-error"
        >
          <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
