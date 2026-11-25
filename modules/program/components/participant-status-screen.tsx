'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertCircle, AlertTriangle, Loader2, Lock, RefreshCw } from 'lucide-react';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { COMPANY_PROFILE_PATH } from '@/modules/dashboard/constants/company-dashboard';
import { Button, Card } from '@/shared/components/ui';
import { cn } from '@/shared/lib/utils';
import {
  PARTICIPANT_COPY as C,
  PARTICIPANTS_PATH,
} from '../constants/participant-management';

/**
 * Skeleton Loading PB-13 sesuai wf13 & mo13 ("Memuat undangan dan peserta...").
 */
export function ParticipantLoadingSkeleton() {
  return (
    <div>
      <h1 className="font-heading text-[24px] font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
        {C.pageTitle}
      </h1>
      <p className="mt-1 text-sm text-orca-ink-body">{C.pageSubtitle}</p>

      <p className="mt-3 flex items-center gap-2 text-sm text-orca-ink-muted" role="status">
        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
        <span>{C.loadingText}</span>
      </p>

      <div className="mt-6 grid gap-4" aria-busy="true">
        <div className="h-14 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-24 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-40 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-40 animate-pulse rounded-orca-card bg-orca-border-subtle" />
      </div>
    </div>
  );
}

export type ParticipantStatusScreenKind =
  | 'session_expired'
  | 'non_admin'
  | 'cross_org_forbidden'
  | 'load_failed';

interface ParticipantStatusScreenProps {
  kind: ParticipantStatusScreenKind;
  message?: string;
  fallbackPath?: string;
  fallbackLabel?: string;
  isRetrying?: boolean;
  onRetry?: () => void;
}

/**
 * Layar status penuh PB-13 sesuai wf13 & mo13:
 * - AF-01: Sesi Berakhir -> Masuk
 * - AF-02: Bukan Admin Berwenang -> Lihat Profil Saya (+ dashboard peran)
 * - EF-02: Akses Lintas Organisasi -> Kembali ke Peserta Saya
 * - EF-01: Gangguan Layanan -> Coba Lagi
 */
export function ParticipantStatusScreen({
  kind,
  message,
  fallbackPath,
  fallbackLabel,
  isRetrying = false,
  onRetry,
}: ParticipantStatusScreenProps) {
  const config = {
    session_expired: {
      Icon: AlertTriangle,
      iconColor: 'text-orca-status-warning',
      bg: 'bg-orca-status-warning-bg',
      border: 'border-orca-status-warning',
      title: 'Sesi Berakhir',
      defaultMessage: C.af01SessionExpired,
    },
    non_admin: {
      Icon: Lock,
      iconColor: 'text-orca-status-error',
      bg: 'bg-orca-status-error-bg',
      border: 'border-orca-status-error',
      title: 'Akses Ditolak',
      defaultMessage: C.af02NonAdminForbidden,
    },
    cross_org_forbidden: {
      Icon: Lock,
      iconColor: 'text-orca-status-error',
      bg: 'bg-orca-status-error-bg',
      border: 'border-orca-status-error',
      title: 'Akses Ditolak',
      defaultMessage: C.ef02CrossOrgForbidden,
    },
    load_failed: {
      Icon: AlertCircle,
      iconColor: 'text-orca-status-error',
      bg: 'bg-orca-status-error-bg',
      border: 'border-orca-status-error',
      title: 'Data Peserta Tidak Dapat Dimuat',
      defaultMessage: C.ef01ServiceError,
    },
  }[kind];

  const { Icon, iconColor, bg, border, title, defaultMessage } = config;
  const primaryLinkClass =
    'inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-primary bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto';
  const secondaryLinkClass =
    'inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-6 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto';

  return (
    <Card
      aria-labelledby="participant-status-title"
      className="mx-auto mt-6 max-w-[560px] text-center"
    >
      <span className={cn('mx-auto grid h-12 w-12 place-items-center rounded-full', bg)}>
        <Icon className={cn('h-6 w-6', iconColor)} strokeWidth={2} aria-hidden="true" />
      </span>

      <h1
        id="participant-status-title"
        className="mt-3 font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
      >
        {title}
      </h1>

      <p
        role="alert"
        className={cn(
          'mt-3 rounded-orca-btn border p-4 text-left text-sm leading-5 text-orca-ink-body',
          border,
          bg
        )}
      >
        {message ?? defaultMessage}
      </p>

      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {kind === 'session_expired' && (
          <Link href={`${LOGIN_PATH}?reason=session_expired`} className={primaryLinkClass}>
            Masuk
          </Link>
        )}

        {kind === 'non_admin' && (
          <>
            <Link href={COMPANY_PROFILE_PATH} className={primaryLinkClass}>
              Lihat Profil Saya
            </Link>
            {fallbackPath && (
              <Link href={fallbackPath} className={secondaryLinkClass}>
                {fallbackLabel ? `Ke ${fallbackLabel}` : 'Kembali ke Dashboard'}
              </Link>
            )}
          </>
        )}

        {kind === 'cross_org_forbidden' && (
          <Link href={PARTICIPANTS_PATH} className={primaryLinkClass}>
            Kembali ke Peserta Saya
          </Link>
        )}

        {kind === 'load_failed' && (
          <Button
            type="button"
            variant="primary"
            isLoading={isRetrying}
            loadingText={C.loadingText}
            leftIcon={<RefreshCw className="h-5 w-5" strokeWidth={2} />}
            onClick={onRetry}
            className="w-full sm:w-auto"
          >
            Coba Lagi
          </Button>
        )}
      </div>
    </Card>
  );
}
