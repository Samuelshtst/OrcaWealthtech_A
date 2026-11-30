'use client';

import * as React from 'react';
import { Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Input } from '@/shared/components/ui/input';
import { cn } from '@/shared/lib/utils';
import { changePasswordAction } from '../actions/security-action';
import { SECURITY_COPY as M } from '../constants/security';
import { getPasswordStrength, PASSWORD_STRENGTH_META } from '../lib/password-strength';
import { changePasswordSchema, toChangePasswordFieldErrors } from '../schemas/security-schema';
import type { ChangePasswordFieldErrors } from '../types/security';
import { FormAlert, type AlertTone } from './form-alert';

interface SecurityPasswordCardProps {
  initialLastChangedAt: string | null;
  onSessionExpired: (message?: string) => void;
  onActivityChanged?: () => void;
}

interface BannerState {
  tone: AlertTone;
  title: string;
  body?: string;
  canRetry?: boolean;
}

function formatWibDateTime(iso: string): string {
  try {
    const formatted = new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Jakarta',
    }).format(new Date(iso));
    return `${formatted} WIB`;
  } catch {
    return iso;
  }
}

/**
 * Kartu pembaruan kata sandi (PB-25):
 * - Verifikasi kata sandi saat ini (bcrypt) + hash baru di server
 * - Indikator kekuatan kata sandi + toggle tampil/sembunyi 48×48px
 */
export function SecurityPasswordCard({
  initialLastChangedAt,
  onSessionExpired,
  onActivityChanged,
}: SecurityPasswordCardProps) {
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');

  const [showCurrent, setShowCurrent] = React.useState(false);
  const [showNew, setShowNew] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);

  const [fieldErrors, setFieldErrors] = React.useState<ChangePasswordFieldErrors>({});
  const [banner, setBanner] = React.useState<BannerState | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [lastChangedAt, setLastChangedAt] = React.useState<string | null>(initialLastChangedAt);

  const strengthLevel = getPasswordStrength(newPassword);
  const strengthMeta = strengthLevel ? PASSWORD_STRENGTH_META[strengthLevel] : null;

  const submitPayload = async () => {
    setBanner(null);
    const payload = { currentPassword, newPassword, confirmPassword };
    const parsed = changePasswordSchema.safeParse(payload);

    if (!parsed.success) {
      setFieldErrors(toChangePasswordFieldErrors(parsed.error));
      setBanner({ tone: 'error', title: M.invalidChange });
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const res = await changePasswordAction(parsed.data);
      if (!res.ok) {
        if (res.code === 'UNAUTHENTICATED') {
          onSessionExpired(res.message);
          return;
        }
        if (res.fieldErrors) {
          setFieldErrors(res.fieldErrors);
        }
        setBanner({
          tone: 'error',
          title: res.message,
          canRetry: res.code === 'AUDIT_UNAVAILABLE' || res.code === 'SERVICE_UNAVAILABLE',
        });
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
      setLastChangedAt(res.changedAt);
      setBanner({ tone: 'success', title: res.message });
      onActivityChanged?.();
    } catch {
      setBanner({
        tone: 'error',
        title: M.auditUnavailable,
        canRetry: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitPayload();
  };

  return (
    <Card>
      <CardHeader className="border-b border-orca-border-subtle pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orca-surface-muted text-orca-primary"
            >
              <KeyRound className="h-5 w-5" strokeWidth={2} />
            </span>
            <div>
              <CardTitle>{M.passwordCardTitle}</CardTitle>
              <CardDescription className="mt-1">{M.passwordCardDescription}</CardDescription>
            </div>
          </div>
          <p className="text-xs text-orca-ink-muted tabular-nums">
            {lastChangedAt
              ? `${M.lastPasswordChangedPrefix} ${formatWibDateTime(lastChangedAt)}`
              : M.lastPasswordNever}
          </p>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {banner && (
          <FormAlert
            tone={banner.tone}
            title={banner.title}
            className="mb-5"
            action={
              banner.canRetry ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => void submitPayload()}
                  disabled={isSubmitting}
                  className="mt-3 min-h-[48px] px-4"
                >
                  {M.retryButton}
                </Button>
              ) : undefined
            }
          />
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            id="currentPassword"
            name="currentPassword"
            label={M.currentPasswordLabel}
            isRequired
            type={showCurrent ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Masukkan kata sandi saat ini"
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value);
              if (fieldErrors.currentPassword) {
                setFieldErrors((prev) => ({ ...prev, currentPassword: undefined }));
              }
            }}
            disabled={isSubmitting}
            errorMessage={fieldErrors.currentPassword}
            aria-invalid={fieldErrors.currentPassword ? true : undefined}
            leftIcon={<Lock className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
            className="pr-16"
            rightIcon={
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                disabled={isSubmitting}
                aria-label={
                  showCurrent ? 'Sembunyikan kata sandi saat ini' : 'Tampilkan kata sandi saat ini'
                }
                aria-pressed={showCurrent}
                className="-mr-2.5 grid h-12 w-12 place-items-center rounded-orca-input text-orca-ink-muted hover:text-orca-ink-heading focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/45 disabled:cursor-not-allowed"
              >
                {showCurrent ? (
                  <EyeOff className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Eye className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                )}
              </button>
            }
          />

          <div>
            <Input
              id="newPassword"
              name="newPassword"
              label={M.newPasswordLabel}
              isRequired
              type={showNew ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Buat kata sandi baru"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (fieldErrors.newPassword) {
                  setFieldErrors((prev) => ({ ...prev, newPassword: undefined }));
                }
              }}
              disabled={isSubmitting}
              errorMessage={fieldErrors.newPassword}
              aria-invalid={fieldErrors.newPassword ? true : undefined}
              leftIcon={<Lock className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
              className="pr-16"
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  disabled={isSubmitting}
                  aria-label={
                    showNew ? 'Sembunyikan kata sandi baru' : 'Tampilkan kata sandi baru'
                  }
                  aria-pressed={showNew}
                  className="-mr-2.5 grid h-12 w-12 place-items-center rounded-orca-input text-orca-ink-muted hover:text-orca-ink-heading focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/45 disabled:cursor-not-allowed"
                >
                  {showNew ? (
                    <EyeOff className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Eye className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                  )}
                </button>
              }
            />

            {strengthMeta && (
              <div className="mt-2 flex items-center gap-2" aria-live="polite">
                <div className="flex flex-1 gap-1" aria-hidden="true">
                  {[1, 2, 3, 4].map((i) => (
                    <span
                      key={i}
                      className={cn(
                        'h-1.5 flex-1 rounded-full',
                        i <= strengthMeta.segments ? strengthMeta.barClass : 'bg-orca-border-subtle'
                      )}
                    />
                  ))}
                </div>
                <span className={cn('text-xs font-semibold', strengthMeta.textClass)}>
                  Kekuatan: {strengthMeta.label}
                </span>
              </div>
            )}
            <p className="mt-1 text-xs leading-4 text-orca-ink-muted">{M.passwordHint}</p>
          </div>

          <Input
            id="confirmPassword"
            name="confirmPassword"
            label={M.confirmPasswordLabel}
            isRequired
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Ulangi kata sandi baru"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (fieldErrors.confirmPassword) {
                setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
              }
            }}
            disabled={isSubmitting}
            errorMessage={fieldErrors.confirmPassword}
            aria-invalid={fieldErrors.confirmPassword ? true : undefined}
            leftIcon={<Lock className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
            className="pr-16"
            rightIcon={
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                disabled={isSubmitting}
                aria-label={
                  showConfirm
                    ? 'Sembunyikan konfirmasi kata sandi'
                    : 'Tampilkan konfirmasi kata sandi'
                }
                aria-pressed={showConfirm}
                className="-mr-2.5 grid h-12 w-12 place-items-center rounded-orca-input text-orca-ink-muted hover:text-orca-ink-heading focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/45 disabled:cursor-not-allowed"
              >
                {showConfirm ? (
                  <EyeOff className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Eye className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                )}
              </button>
            }
          />

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              loadingText={M.savingPasswordButton}
              className="w-full sm:w-auto"
            >
              {M.savePasswordButton}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
