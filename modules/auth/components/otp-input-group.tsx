'use client';

import * as React from 'react';
import { cn } from '@/shared/lib/utils';

interface OtpInputGroupProps {
  value: string;
  onChange: (nextValue: string) => void;
  length?: number;
  disabled?: boolean;
  hasError?: boolean;
  labelledBy?: string;
}

/**
 * 6 kotak input digit numerik OTP sesuai wf26 & mo26:
 * - Tinggi sentuh minimal 48px, angka sejajar (.tabular-nums)
 * - Mendukung auto-advance, Backspace, tombol panah kiri/kanan, dan Paste 6 digit sekaligus.
 */
export function OtpInputGroup({
  value,
  onChange,
  length = 6,
  disabled = false,
  hasError = false,
  labelledBy,
}: OtpInputGroupProps) {
  const inputRefs = React.useRef<Array<HTMLInputElement | null>>([]);
  const digits = React.useMemo(
    () => Array.from({ length }, (_, idx) => value[idx] ?? ''),
    [value, length]
  );

  const commitDigits = (nextDigits: string[]) => {
    onChange(nextDigits.join('').slice(0, length));
  };

  const handleDigitChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...digits];
      next[index] = '';
      commitDigits(next);
      return;
    }

    // Mendukung autofill SMS/email multi-digit langsung ke satu input.
    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, length).split('');
      const next = Array.from({ length }, (_, idx) => pasted[idx] ?? '');
      commitDigits(next);
      const focusIdx = Math.min(pasted.length, length - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned.slice(-1);
    commitDigits(next);
    if (index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      commitDigits(next);
      inputRefs.current[index - 1]?.focus();
      e.preventDefault();
      return;
    }
    if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
      e.preventDefault();
      return;
    }
    if (e.key === 'ArrowRight' && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
      e.preventDefault();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    const next = Array.from({ length }, (_, idx) => pasted[idx] ?? '');
    commitDigits(next);
    const focusIdx = Math.min(pasted.length, length - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  return (
    <div className="flex items-center gap-2" role="group" aria-labelledby={labelledBy}>
      {digits.map((digit, index) => (
        <div
          key={index}
          className={cn(
            'flex min-h-[48px] min-w-0 max-w-[64px] flex-1 rounded-orca-input border-[1.5px] bg-white transition-all focus-within:ring-4',
            hasError
              ? 'border-orca-status-error focus-within:border-orca-status-error focus-within:ring-orca-status-error/20'
              : 'border-orca-border focus-within:border-orca-accent focus-within:ring-orca-accent/25',
            disabled && 'bg-orca-surface-muted opacity-75'
          )}
        >
          <input
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            maxLength={length}
            aria-label={`Digit ${index + 1}`}
            value={digit}
            disabled={disabled}
            onChange={(e) => handleDigitChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            className="min-h-[48px] w-full min-w-0 bg-transparent text-center font-sans text-xl font-semibold tabular-nums text-orca-ink-heading outline-none disabled:cursor-not-allowed disabled:text-orca-ink-muted"
          />
        </div>
      ))}
    </div>
  );
}
