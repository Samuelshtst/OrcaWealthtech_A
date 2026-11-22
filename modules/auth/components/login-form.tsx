'use client';

import * as React from 'react';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { cn } from '@/shared/lib/utils';
import type { LoginFieldErrors, LoginFieldName, LoginFormValues } from '../types/login';

interface LoginFormProps {
  values: LoginFormValues;
  errors: LoginFieldErrors;
  credentialError?: boolean;
  isSubmitting: boolean;
  isRedirecting: boolean;
  focusTarget?: LoginFieldName | null;
  focusSignal: number;
  onFieldChange: <K extends keyof LoginFormValues>(field: K, value: LoginFormValues[K]) => void;
  onEmailBlur: () => void;
  onSubmit: () => void;
}

/** Formulir Login PB-02 (wf2-login.md & mo2-login.html). */
export function LoginForm({
  values,
  errors,
  credentialError = false,
  isSubmitting,
  isRedirecting,
  focusTarget,
  focusSignal,
  onFieldChange,
  onEmailBlur,
  onSubmit,
}: LoginFormProps) {
  const [showPassword, setShowPassword] = React.useState(false);
  const emailRef = React.useRef<HTMLInputElement>(null);
  const passwordRef = React.useRef<HTMLInputElement>(null);

  const isLocked = isSubmitting || isRedirecting;

  React.useEffect(() => {
    if (focusSignal === 0) return;
    if (focusTarget === 'password') {
      passwordRef.current?.focus();
    } else if (focusTarget === 'email') {
      emailRef.current?.focus();
    } else if (errors.email) {
      emailRef.current?.focus();
    } else if (errors.password) {
      passwordRef.current?.focus();
    }
  }, [focusSignal, focusTarget, errors.email, errors.password]);

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isLocked) return;
    onSubmit();
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      noValidate
      aria-busy={isSubmitting}
      className="mt-6 space-y-4"
    >
      <Input
        ref={emailRef}
        id="login-email"
        name="email"
        label="Email"
        isRequired
        type="email"
        inputMode="email"
        autoComplete="username"
        placeholder="nama@email.com"
        value={values.email}
        onChange={(e) => onFieldChange('email', e.target.value)}
        onBlur={onEmailBlur}
        readOnly={isLocked}
        errorMessage={errors.email}
        aria-invalid={errors.email || credentialError ? true : undefined}
        leftIcon={<Mail className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
        className={cn(
          'text-base',
          credentialError && !errors.email && 'border-orca-status-error focus:ring-orca-status-error/20',
          isLocked && 'bg-orca-surface-muted text-orca-ink-muted'
        )}
      />

      <Input
        ref={passwordRef}
        id="login-password"
        name="password"
        label="Kata Sandi"
        isRequired
        type={showPassword ? 'text' : 'password'}
        autoComplete="current-password"
        placeholder="Masukkan kata sandi Anda"
        value={values.password}
        onChange={(e) => onFieldChange('password', e.target.value)}
        readOnly={isLocked}
        errorMessage={errors.password}
        aria-invalid={errors.password || credentialError ? true : undefined}
        leftIcon={<Lock className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
        className={cn(
          'pr-14 text-base',
          credentialError &&
            !errors.password &&
            'border-orca-status-error focus:ring-orca-status-error/20',
          isLocked && 'bg-orca-surface-muted text-orca-ink-muted'
        )}
        rightIcon={
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            disabled={isLocked}
            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            aria-pressed={showPassword}
            className="-mr-2.5 grid h-12 w-12 place-items-center rounded-orca-input text-orca-ink-muted hover:text-orca-ink-heading focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/45 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {showPassword ? (
              <EyeOff className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Eye className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        }
      />

      <Button
        type="submit"
        className="mt-2 w-full"
        isLoading={isLocked}
        loadingText={isRedirecting ? 'Mengalihkan...' : 'Memproses...'}
      >
        Masuk ke Akun
      </Button>
    </form>
  );
}
