'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Lock,
  RefreshCw,
  ShieldAlert,
  Target,
} from 'lucide-react';
import { Button, Card } from '@/shared/components/ui';
import { ORCA_GOALS_COPY as C, ORCA_GOALS_PATH } from '../constants/orca-goals';

export type OrcaGoalsStatusVariant =
  | 'forbidden_role'
  | 'forbidden_owner'
  | 'not_found'
  | 'inactive_account'
  | 'unavailable';

interface OrcaGoalsStatusScreenProps {
  variant: OrcaGoalsStatusVariant;
  message?: string;
  reasonDetail?: string;
  actionHref?: string;
  actionLabel?: string;
  isRetrying?: boolean;
  onRetry?: () => void;
}

export function OrcaGoalsStatusScreen({
  variant,
  message,
  reasonDetail,
  actionHref,
  actionLabel,
  isRetrying = false,
  onRetry,
}: OrcaGoalsStatusScreenProps) {
  const config: Record<
    OrcaGoalsStatusVariant,
    {
      title: string;
      defaultMessage: string;
      icon: React.ReactNode;
      defaultHref?: string;
      defaultLabel?: string;
    }
  > = {
    forbidden_role: {
      title: C.roleNotAllowedTitle,
      defaultMessage: C.roleNotAllowedMessage,
      icon: (
        <ShieldAlert
          className="h-12 w-12 text-orca-status-error"
          strokeWidth={2}
          aria-hidden="true"
        />
      ),
      defaultHref: '/dashboard/perusahaan',
      defaultLabel: C.backToCompanyDashboardCta,
    },
    forbidden_owner: {
      title: C.a6ForbiddenTitle,
      defaultMessage: C.a6ForbiddenMessage,
      icon: (
        <ShieldAlert
          className="h-12 w-12 text-orca-status-error"
          strokeWidth={2}
          aria-hidden="true"
        />
      ),
      defaultHref: ORCA_GOALS_PATH,
      defaultLabel: C.backToGoalsCta,
    },
    not_found: {
      title: C.notFoundTitle,
      defaultMessage: C.notFoundMessage,
      icon: (
        <Target
          className="h-12 w-12 text-orca-ink-muted"
          strokeWidth={2}
          aria-hidden="true"
        />
      ),
      defaultHref: ORCA_GOALS_PATH,
      defaultLabel: C.backToGoalsCta,
    },
    inactive_account: {
      title: C.inactiveAccountTitle,
      defaultMessage: C.inactiveAccountMessage,
      icon: (
        <Lock
          className="h-12 w-12 text-orca-secondary"
          strokeWidth={2}
          aria-hidden="true"
        />
      ),
      defaultHref: '/profil',
      defaultLabel: C.viewProfileCta,
    },
    unavailable: {
      title: 'Tujuan belum dapat dimuat',
      defaultMessage: C.a7LoadError,
      icon: (
        <AlertCircle
          className="h-12 w-12 text-orca-status-error"
          strokeWidth={2}
          aria-hidden="true"
        />
      ),
    },
  };

  const current = config[variant];
  const resolvedHref = actionHref ?? current.defaultHref;
  const resolvedLabel = actionLabel ?? current.defaultLabel;

  return (
    <Card className="flex flex-col items-center p-8 text-center">
      {current.icon}
      <h2 className="mt-3 font-heading text-2xl font-bold text-orca-ink-heading">
        {current.title}
      </h2>
      <p className="mt-2 max-w-md text-sm text-orca-ink-body">
        {message || current.defaultMessage}
      </p>
      {reasonDetail && (
        <p className="mt-1.5 max-w-md text-xs text-orca-ink-muted">{reasonDetail}</p>
      )}

      <div className="mt-6 flex w-full max-w-[320px] flex-col gap-3">
        {variant === 'unavailable' && onRetry && (
          <Button
            type="button"
            variant="primary"
            isLoading={isRetrying}
            loadingText="Memuat ulang..."
            leftIcon={<RefreshCw className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
            onClick={onRetry}
            className="w-full"
          >
            {C.retryButton}
          </Button>
        )}
        {resolvedHref && resolvedLabel && (
          <Link
            href={resolvedHref}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            {resolvedLabel}
          </Link>
        )}
      </div>
    </Card>
  );
}
