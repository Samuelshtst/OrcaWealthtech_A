'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/shared/components/ui/button';
import { loginAction } from '../actions/login-action';
import { AuthShell } from '../components/auth-shell';
import { FormAlert } from '../components/form-alert';
import { LoginForm } from '../components/login-form';
import {
  DASHBOARD_ROUTES,
  HELP_PATH,
  LOGIN_ALERTS,
  LOGIN_NOTICE_BANNERS,
  LOGIN_SHELL_COPY,
  REGISTER_PATH,
} from '../constants/login';
import { OTP_VERIFY_PATH } from '../constants/otp';
import { loginSchema, toLoginFieldErrors } from '../schemas/login-schema';
import { emailSchema } from '../schemas/register-schema';
import type {
  LoginFailureCode,
  LoginFieldErrors,
  LoginFieldName,
  LoginFormValues,
  LoginNoticeReason,
} from '../types/login';
import type { AccountType } from '../types/register';

interface LoginPageViewProps {
  initialNotice?: LoginNoticeReason | null;
}

const EMPTY_VALUES: LoginFormValues = {
  email: '',
  password: '',
};

const linkFocusClass =
  'rounded-orca-input focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/45';

/** View utama PB-02 Login: formulir autentikasi + banner status + redirect sesuai peran. */
export function LoginPageView({ initialNotice = null }: LoginPageViewProps) {
  const router = useRouter();
  const [values, setValues] = React.useState<LoginFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = React.useState<LoginFieldErrors>({});
  const [alert, setAlert] = React.useState<LoginFailureCode | null>(null);
  const [notice, setNotice] = React.useState<LoginNoticeReason | null>(initialNotice);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [redirectRole, setRedirectRole] = React.useState<AccountType | null>(null);
  const [focusTarget, setFocusTarget] = React.useState<LoginFieldName | null>(null);
  const [focusSignal, setFocusSignal] = React.useState(0);

  const alertRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setNotice(initialNotice);
  }, [initialNotice]);

  React.useEffect(() => {
    if (alert || redirectRole) {
      alertRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [alert, redirectRole]);

  const handleFieldChange = <K extends keyof LoginFormValues>(
    field: K,
    value: LoginFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (alert === 'INVALID_CREDENTIALS') {
      setAlert(null);
    }
    setErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  /** Validasi format email saat blur apabila sudah diisi (mo2-login.html A2). */
  const handleEmailBlur = () => {
    const trimmed = values.email.trim();
    if (!trimmed || isSubmitting || redirectRole || errors.email) return;
    const parsed = emailSchema.safeParse(trimmed);
    if (!parsed.success) {
      setErrors((prev) => ({ ...prev, email: parsed.error.issues[0]?.message }));
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting || redirectRole) return;

    setNotice(null);
    setAlert(null);

    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors = toLoginFieldErrors(parsed.error);
      setErrors(nextErrors);
      setFocusTarget(nextErrors.email ? 'email' : 'password');
      setFocusSignal((n) => n + 1);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const res = await loginAction(values);
      if (res.ok) {
        setRedirectRole(res.accountType);
        router.replace(res.redirectTo);
        router.refresh();
        return;
      }

      if (res.code === 'VALIDATION') {
        setErrors(res.fieldErrors);
        setFocusTarget(res.fieldErrors.email ? 'email' : 'password');
        setFocusSignal((n) => n + 1);
        return;
      }

      setAlert(res.code);
      if (res.code === 'INVALID_CREDENTIALS') {
        setValues((prev) => ({ ...prev, password: '' }));
        setFocusTarget('password');
        setFocusSignal((n) => n + 1);
      }
    } catch {
      setAlert('SERVICE_UNAVAILABLE');
    } finally {
      setIsSubmitting(false);
    }
  };

  const alertCopy = alert ? LOGIN_ALERTS[alert] : null;
  const noticeCopy = !alert && !redirectRole && notice ? LOGIN_NOTICE_BANNERS[notice] : null;

  return (
    <AuthShell
      heading={LOGIN_SHELL_COPY.heading}
      description={LOGIN_SHELL_COPY.description}
      securityNote={LOGIN_SHELL_COPY.securityNote}
      cardClassName="max-w-[520px]"
    >
      <h1 className="font-heading text-xl font-bold leading-7 tracking-[-0.01em] text-orca-ink-heading sm:text-2xl sm:leading-8">
        Masuk ke Akun
      </h1>
      <p className="mt-2 text-sm leading-5 text-orca-ink-body">
        Gunakan email dan kata sandi Anda untuk membuka dashboard Anda.
      </p>

      {redirectRole && (
        <FormAlert
          ref={alertRef}
          tone="success"
          title="Berhasil masuk"
          progressBar
          className="mt-6"
        >
          Mengalihkan ke {DASHBOARD_ROUTES[redirectRole].label}...
        </FormAlert>
      )}

      {alertCopy && !redirectRole && (
        <FormAlert
          ref={alertRef}
          tone={alertCopy.tone}
          pill={alertCopy.pill}
          title={alertCopy.title}
          className="mt-6"
          action={
            alert === 'ACCOUNT_PENDING' ? (
              <Link
                href={`${OTP_VERIFY_PATH}?reason=unverified`}
                className={`mt-1 inline-flex min-h-[48px] items-center font-semibold text-orca-secondary underline underline-offset-2 ${linkFocusClass}`}
              >
                Verifikasi Kontak (OTP)
              </Link>
            ) : alertCopy.showHelpLink ? (
              <Link
                href={HELP_PATH}
                className={`mt-1 inline-flex min-h-[48px] items-center font-semibold text-orca-secondary underline underline-offset-2 ${linkFocusClass}`}
              >
                Hubungi Bantuan
              </Link>
            ) : alertCopy.showRetry ? (
              <Button
                type="button"
                variant="secondary"
                className="mt-3 w-full border-orca-primary sm:w-auto"
                onClick={handleSubmit}
                disabled={isSubmitting}
              >
                Coba Lagi
              </Button>
            ) : undefined
          }
        >
          {alertCopy.body}
        </FormAlert>
      )}

      {noticeCopy && (
        <FormAlert tone={noticeCopy.tone} title={noticeCopy.title} className="mt-6">
          {noticeCopy.body}
        </FormAlert>
      )}

      <LoginForm
        values={values}
        errors={errors}
        credentialError={alert === 'INVALID_CREDENTIALS'}
        isSubmitting={isSubmitting}
        isRedirecting={Boolean(redirectRole)}
        focusTarget={focusTarget}
        focusSignal={focusSignal}
        onFieldChange={handleFieldChange}
        onEmailBlur={handleEmailBlur}
        onSubmit={handleSubmit}
      />

      <Link
        href={REGISTER_PATH}
        className={`mt-4 flex min-h-[48px] items-center justify-center text-sm text-orca-ink-body ${linkFocusClass}`}
      >
        Belum punya akun?&nbsp;
        <span className="font-semibold text-orca-secondary underline underline-offset-2">
          Daftar Gratis
        </span>
      </Link>
    </AuthShell>
  );
}
