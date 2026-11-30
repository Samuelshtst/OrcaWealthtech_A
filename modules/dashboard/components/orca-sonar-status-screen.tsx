'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertCircle, Lock, ShieldAlert } from 'lucide-react';
import { Button, Card } from '@/shared/components/ui';
import { ORCA_SONAR_COPY as C } from '../constants/orca-sonar';

export type OrcaSonarStatusScreenKind =
  | 'session_expired'
  | 'role_not_allowed'
  | 'inactive_account'
  | 'load_failed';

interface OrcaSonarStatusScreenProps {
  kind: OrcaSonarStatusScreenKind;
  message?: string;
  actionHref?: string;
  actionLabel?: string;
  isRetrying?: boolean;
  onRetry?: () => void;
}

export function OrcaSonarStatusScreen({
  kind,
  message,
  actionHref,
  actionLabel,
  isRetrying = false,
  onRetry,
}: OrcaSonarStatusScreenProps) {
  if (kind === 'load_failed') {
    return (
      <div
        role="alert"
        className="mt-4 flex gap-3 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-body"
      >
        <AlertCircle
          className="h-5 w-5 shrink-0 text-orca-status-error"
          strokeWidth={2}
          aria-hidden="true"
        />
        <div className="flex-1">
          <p className="font-semibold text-orca-ink-heading">
            {message ?? C.loadErrorBanner}
          </p>
          {onRetry && (
            <Button
              type="button"
              variant="secondary"
              isLoading={isRetrying}
              loadingText="Memuat ulang..."
              onClick={onRetry}
              className="mt-3 w-full sm:w-auto"
            >
              {C.retryButton}
            </Button>
          )}
        </div>
      </div>
    );
  }

  const isSession = kind === 'session_expired';
  const Icon = isSession ? Lock : ShieldAlert;
  const iconColor = isSession ? 'text-orca-secondary' : 'text-orca-status-error';
  const title = isSession
    ? 'Sesi berakhir'
    : kind === 'inactive_account'
      ? C.inactiveAccountTitle
      : C.roleNotAllowedTitle;
  const body =
    message ??
    (isSession
      ? C.sessionExpiredMessage
      : kind === 'inactive_account'
        ? C.inactiveAccountMessage
        : C.roleNotAllowedMessage);
  const href = actionHref ?? (isSession ? '/login?reason=session_expired' : '/dashboard/perusahaan');
  const label = actionLabel ?? (isSession ? 'Masuk' : 'Kembali ke Dashboard');

  return (
    <Card className="mt-4 flex flex-col items-center gap-3 p-8 text-center">
      <Icon className={`h-12 w-12 ${iconColor}`} strokeWidth={2} aria-hidden="true" />
      <h2 className="font-heading text-2xl font-bold text-orca-ink-heading">{title}</h2>
      <p className="max-w-md text-sm text-orca-ink-body">{body}</p>
      <Link
        href={href}
        className="mt-2 inline-flex min-h-[48px] w-full max-w-[320px] items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-base font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
      >
        {label}
      </Link>
    </Card>
  );
}

export function OrcaSonarLoadingSkeleton() {
  return (
    <div className="space-y-4 lg:space-y-6" aria-busy="true" aria-live="polite">
      <Card className="p-4 lg:p-6">
        <div className="animate-pulse space-y-3">
          <div className="h-7 w-1/3 rounded-lg bg-orca-border-subtle" />
          <div className="h-12 w-full rounded-lg bg-orca-border-subtle" />
          <div className="h-5 w-1/2 rounded-lg bg-orca-border-subtle" />
        </div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-[340px_1fr] lg:gap-6">
        <Card className="p-4 lg:p-6">
          <div className="animate-pulse space-y-3">
            <div className="h-7 w-2/3 rounded-lg bg-orca-border-subtle" />
            <div className="h-5 w-full rounded-lg bg-orca-border-subtle" />
            <div className="h-12 w-full rounded-lg bg-orca-border-subtle" />
          </div>
          <p className="mt-3 text-sm text-orca-ink-muted">{C.loadingText}</p>
        </Card>
        <Card className="p-4 lg:p-6">
          <div className="animate-pulse space-y-3">
            <div className="h-7 w-2/3 rounded-lg bg-orca-border-subtle" />
            <div className="h-5 w-full rounded-lg bg-orca-border-subtle" />
            <div className="h-5 w-full rounded-lg bg-orca-border-subtle" />
            <div className="h-5 w-5/6 rounded-lg bg-orca-border-subtle" />
            <div className="h-24 w-full rounded-lg bg-orca-border-subtle" />
          </div>
        </Card>
      </div>
    </div>
  );
}
