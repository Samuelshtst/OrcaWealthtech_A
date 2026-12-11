'use client';

import * as React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  Mail,
  Phone,
  Ticket,
  User,
} from 'lucide-react';
import { DummyDataDisclaimer } from '@/shared/components/ui/dummy-data-disclaimer';
import { cn } from '@/shared/lib/utils';
import { INDIVIDU_MESSAGES as M } from '../constants/individu';
import type {
  IndividuFieldErrors,
  IndividuFieldName,
  IndividuFormValues,
} from '../types/individu';

export type IndividuFieldRefs = Record<
  IndividuFieldName,
  React.RefObject<HTMLInputElement>
>;

interface IndividuRegistrationFormProps {
  values: IndividuFormValues;
  fieldErrors: IndividuFieldErrors;
  isSubmitting: boolean;
  fieldRefs: IndividuFieldRefs;
  onFieldChange: <K extends keyof IndividuFormValues>(
    field: K,
    value: IndividuFormValues[K]
  ) => void;
  onSubmit: (e: React.FormEvent) => void;
  onBack: () => void;
}

/** Hitung skor kekuatan kata sandi untuk indikator UI 4 segmen sesuai wf8 & mo8. */
function evaluatePasswordStrength(password: string): {
  score: number;
  label: string;
  barClass: string;
} {
  if (!password) {
    return { score: 0, label: '-', barClass: 'bg-orca-border-subtle' };
  }
  const checks = [
    password.length >= 8,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;

  if (checks <= 1) {
    return { score: checks, label: 'Lemah', barClass: 'bg-orca-status-error' };
  }
  if (checks === 2) {
    return { score: 2, label: 'Sedang', barClass: 'bg-orca-status-warning' };
  }
  return { score: checks, label: 'Kuat', barClass: 'bg-orca-status-success' };
}

export function IndividuRegistrationForm({
  values,
  fieldErrors,
  isSubmitting,
  fieldRefs,
  onFieldChange,
  onSubmit,
  onBack,
}: IndividuRegistrationFormProps) {
  const [showPassword, setShowPassword] = React.useState(false);
  const strength = evaluatePasswordStrength(values.password);

  const renderStandardField = ({
    name,
    label,
    placeholder,
    icon: Icon,
    type = 'text',
    inputMode = 'text',
    autoComplete = 'off',
  }: {
    name: Exclude<IndividuFieldName, 'password' | 'agreedToTerms'>;
    label: string;
    placeholder: string;
    icon: typeof User;
    type?: 'text' | 'email' | 'tel';
    inputMode?: 'text' | 'email' | 'tel';
    autoComplete?: string;
  }) => {
    const error = fieldErrors[name];
    const inputId = `individu-${name}`;
    const errorId = `${inputId}-error`;

    return (
      <div className="mt-4">
        <label
          htmlFor={inputId}
          className="block text-sm font-semibold text-orca-ink-heading"
        >
          {label} <span className="text-orca-status-error">*</span>
        </label>

        <div
          className={cn(
            'mt-2 flex min-h-[48px] items-center gap-2.5 rounded-orca-input border-[1.5px] px-4 transition-all',
            isSubmitting ? 'bg-orca-surface-muted' : 'bg-orca-surface-card',
            error
              ? 'border-orca-status-error ring-4 ring-orca-status-error/15'
              : 'border-orca-border focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25'
          )}
        >
          <Icon
            className="h-5 w-5 shrink-0 text-orca-ink-muted"
            strokeWidth={2}
            aria-hidden="true"
          />
          <input
            ref={fieldRefs[name]}
            id={inputId}
            name={name}
            type={type}
            inputMode={inputMode}
            value={values[name]}
            disabled={isSubmitting}
            placeholder={placeholder}
            autoComplete={autoComplete}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            onChange={(e) => onFieldChange(name, e.target.value)}
            className="min-h-[48px] min-w-0 flex-1 bg-transparent text-base text-orca-ink-heading outline-none placeholder:text-orca-ink-muted disabled:cursor-not-allowed"
          />
        </div>

        {error && (
          <p
            id={errorId}
            role="alert"
            className="mt-1.5 flex items-start gap-1.5 text-xs font-medium leading-4 text-orca-status-error"
          >
            <AlertCircle
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  };

  return (
    <form onSubmit={onSubmit} noValidate>
      <DummyDataDisclaimer context="auth" className="mt-4" />

      {renderStandardField({
        name: 'fullName',
        label: 'Nama Lengkap',
        placeholder: 'Nama sesuai identitas',
        icon: User,
        autoComplete: 'name',
      })}

      {renderStandardField({
        name: 'email',
        label: 'Email',
        placeholder: 'nama@email.com',
        icon: Mail,
        type: 'email',
        inputMode: 'email',
        autoComplete: 'email',
      })}

      {renderStandardField({
        name: 'phoneNumber',
        label: 'Nomor Kontak',
        placeholder: 'Contoh: 081234567890',
        icon: Phone,
        type: 'tel',
        inputMode: 'tel',
        autoComplete: 'tel',
      })}

      {/* Kata Sandi + Toggle Eye 48x48 + Indikator Kekuatan Sandi */}
      <div className="mt-4">
        <label
          htmlFor="individu-password"
          className="block text-sm font-semibold text-orca-ink-heading"
        >
          Kata Sandi <span className="text-orca-status-error">*</span>
        </label>

        <div
          className={cn(
            'mt-2 flex min-h-[48px] items-center gap-2.5 rounded-orca-input border-[1.5px] pl-4 pr-1 transition-all',
            isSubmitting ? 'bg-orca-surface-muted' : 'bg-orca-surface-card',
            fieldErrors.password
              ? 'border-orca-status-error ring-4 ring-orca-status-error/15'
              : 'border-orca-border focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25'
          )}
        >
          <Lock
            className="h-5 w-5 shrink-0 text-orca-ink-muted"
            strokeWidth={2}
            aria-hidden="true"
          />
          <input
            ref={fieldRefs.password}
            id="individu-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            value={values.password}
            disabled={isSubmitting}
            placeholder="Minimal 8 karakter"
            autoComplete="new-password"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password ? 'individu-password-error' : undefined
            }
            onChange={(e) => onFieldChange('password', e.target.value)}
            className="min-h-[48px] min-w-0 flex-1 bg-transparent text-base text-orca-ink-heading outline-none placeholder:text-orca-ink-muted disabled:cursor-not-allowed"
          />
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={
              showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
            }
            aria-pressed={showPassword}
            className="grid min-h-[48px] w-12 shrink-0 place-items-center rounded-orca-input text-orca-ink-muted transition-colors hover:text-orca-ink-heading focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed"
          >
            {showPassword ? (
              <EyeOff className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Eye className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        </div>

        {fieldErrors.password && (
          <p
            id="individu-password-error"
            role="alert"
            className="mt-1.5 flex items-start gap-1.5 text-xs font-medium leading-4 text-orca-status-error"
          >
            <AlertCircle
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>{fieldErrors.password}</span>
          </p>
        )}

        <div className="mt-2 flex items-center gap-2" aria-live="polite">
          <div className="flex flex-1 gap-1" aria-hidden="true">
            {[1, 2, 3, 4].map((segment) => (
              <span
                key={segment}
                className={cn(
                  'h-1 flex-1 rounded-full transition-colors',
                  segment <= strength.score
                    ? strength.barClass
                    : 'bg-orca-border-subtle'
                )}
              />
            ))}
          </div>
          <span className="text-xs text-orca-ink-muted">
            Kekuatan sandi: {strength.label}
          </span>
        </div>
      </div>

      {/* Callout AF-01: Kode perusahaan tidak diperlukan */}
      <div className="mt-4 flex items-start gap-2 rounded-orca-input bg-orca-status-info-bg p-3 text-xs leading-4 text-orca-status-info">
        <Ticket className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>{M.noCompanyCodeInfo}</span>
      </div>

      {/* Persetujuan wajib & pemahaman batasan layanan */}
      <div className="mt-4">
        <label
          htmlFor="individu-agreedToTerms"
          className={cn(
            'flex min-h-[48px] cursor-pointer items-start gap-3 rounded-orca-input border-[1.5px] p-4 transition-all',
            isSubmitting && 'cursor-not-allowed bg-orca-surface-muted',
            fieldErrors.agreedToTerms
              ? 'border-orca-status-error ring-4 ring-orca-status-error/15'
              : 'border-orca-border focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25'
          )}
        >
          <input
            ref={fieldRefs.agreedToTerms}
            id="individu-agreedToTerms"
            name="agreedToTerms"
            type="checkbox"
            checked={values.agreedToTerms}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.agreedToTerms)}
            aria-describedby={
              fieldErrors.agreedToTerms ? 'individu-agreement-error' : undefined
            }
            onChange={(e) => onFieldChange('agreedToTerms', e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-orca-primary"
          />
          <span className="text-sm leading-5 text-orca-ink-body">
            Saya menyetujui{' '}
            <a
              href="/syarat-ketentuan"
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="font-semibold text-orca-secondary underline underline-offset-2 hover:text-orca-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent rounded-sm"
            >
              Syarat &amp; Ketentuan
            </a>{' '}
            dan{' '}
            <a
              href="/kebijakan-privasi"
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="font-semibold text-orca-secondary underline underline-offset-2 hover:text-orca-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent rounded-sm"
            >
              Kebijakan Privasi
            </a>
            , serta memahami batasan layanan Customer Individu.
          </span>
        </label>

        {fieldErrors.agreedToTerms && (
          <p
            id="individu-agreement-error"
            role="alert"
            className="mt-1.5 flex items-start gap-1.5 text-xs font-medium leading-4 text-orca-status-error"
          >
            <AlertCircle
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>{fieldErrors.agreedToTerms}</span>
          </p>
        )}
      </div>

      {/* Info batasan layanan mitra */}
      <div className="mt-4 flex items-start gap-2 rounded-orca-input bg-orca-status-info-bg p-3 text-xs leading-4 text-orca-status-info">
        <Info className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>{M.limitedServiceInfo}</span>
      </div>

      {/* Tombol Utama: Buat Akun */}
      <button
        id="submit-individu-btn"
        type="submit"
        disabled={isSubmitting}
        className={cn(
          'mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-primary bg-orca-primary px-6 font-heading text-base font-semibold text-white transition-all',
          'hover:border-orca-primary-hover hover:bg-orca-primary-hover',
          'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25',
          'disabled:cursor-not-allowed disabled:border-orca-border disabled:bg-orca-border disabled:text-orca-ink-muted'
        )}
      >
        {isSubmitting ? (
          <>
            <Loader2
              className="h-5 w-5 animate-spin text-white"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>Membuat Akun...</span>
          </>
        ) : (
          <span>Buat Akun</span>
        )}
      </button>

      {/* Tombol Sekunder: Kembali */}
      <button
        id="back-individu-btn"
        type="button"
        disabled={isSubmitting}
        onClick={onBack}
        className={cn(
          'mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-6 font-heading text-sm font-semibold text-orca-primary transition-all',
          'hover:border-orca-primary',
          'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25',
          'disabled:cursor-not-allowed disabled:text-orca-ink-muted'
        )}
      >
        <ArrowLeft className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        <span>Kembali</span>
      </button>
    </form>
  );
}
