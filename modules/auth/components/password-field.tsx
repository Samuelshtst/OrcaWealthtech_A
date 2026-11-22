'use client';

import * as React from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { Input } from '@/shared/components/ui/input';
import { cn } from '@/shared/lib/utils';
import { getPasswordStrength, PASSWORD_STRENGTH_META } from '../lib/password-strength';

interface PasswordFieldProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}

/** Input kata sandi + toggle Eye/EyeOff 48×48 + indikator kekuatan. */
export const PasswordField = React.forwardRef<HTMLInputElement, PasswordFieldProps>(
  ({ value, onChange, error, disabled }, ref) => {
    const [visible, setVisible] = React.useState(false);
    const level = getPasswordStrength(value);
    const meta = level ? PASSWORD_STRENGTH_META[level] : null;

    return (
      <div>
        <Input
          ref={ref}
          id="password"
          name="password"
          label="Kata Sandi"
          isRequired
          type={visible ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="Buat kata sandi"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          errorMessage={error}
          aria-invalid={error ? true : undefined}
          leftIcon={<Lock className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
          className="pr-16"
          rightIcon={
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              disabled={disabled}
              aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              aria-pressed={visible}
              className="-mr-2.5 grid h-12 w-12 place-items-center rounded-orca-input text-orca-ink-muted hover:text-orca-ink-heading focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/45 disabled:cursor-not-allowed"
            >
              {visible ? (
                <EyeOff className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Eye className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          }
        />

        {meta && (
          <div className="mt-2 flex items-center gap-2" aria-live="polite">
            <div className="flex flex-1 gap-1" aria-hidden="true">
              {[1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className={cn(
                    'h-1.5 flex-1 rounded-full',
                    i <= meta.segments ? meta.barClass : 'bg-orca-border-subtle'
                  )}
                />
              ))}
            </div>
            <span className={cn('text-xs font-semibold', meta.textClass)}>
              Kekuatan: {meta.label}
            </span>
          </div>
        )}
        <p className="mt-1 text-xs leading-4 text-orca-ink-muted">
          Minimal 8 karakter, huruf dan angka.
        </p>
      </div>
    );
  }
);

PasswordField.displayName = 'PasswordField';
