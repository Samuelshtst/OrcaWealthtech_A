'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertCircle, AlertTriangle, Loader2, Lock, RefreshCw } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { PROFILE_MESSAGES as M, PROFILE_PATH } from '../constants/profile';
import { LOGIN_PATH } from '../constants/register';

/** State Loading Muat Profil (wf9: skeleton #E2E8F0 + "Memuat profil Anda...") */
export function ProfileLoadingState() {
  return (
    <div>
      <h1 className="font-heading text-2xl font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
        {M.viewTitle}
      </h1>
      <p className="mt-1 flex items-center gap-2 text-sm text-orca-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
        <span>{M.loadingProfile}</span>
      </p>
      <div className="mt-6 grid gap-4" aria-busy="true" aria-label={M.loadingProfile}>
        <div className="h-24 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-64 animate-pulse rounded-orca-card bg-orca-border-subtle" />
      </div>
    </div>
  );
}

interface ProfileStatusCardProps {
  variant: 'session_expired' | 'load_failed' | 'access_denied';
  message?: string;
  isReloading?: boolean;
  onReload?: () => void;
}

/**
 * Layar status penuh untuk EF-01 (Sesi Berakhir), EF-02 (Gagal Dimuat), dan EF-04 (Akses Ditolak)
 * sesuai wf9-profil-dan-pengaturan-akun.md & mo9-profil-dan-pengaturan-akun.html.
 */
export function ProfileStatusScreen({
  variant,
  message,
  isReloading = false,
  onReload,
}: ProfileStatusCardProps) {
  if (variant === 'session_expired') {
    return (
      <Card className="mx-auto mt-6 max-w-[560px] text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-orca-status-warning-bg">
          <AlertTriangle
            className="h-6 w-6 text-orca-status-warning"
            strokeWidth={2}
            aria-hidden="true"
          />
        </span>
        <h1 className="mt-3 font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
          {M.sessionExpiredTitle}
        </h1>
        <p
          role="alert"
          className="mt-3 rounded-xl border border-orca-status-warning bg-orca-status-warning-bg p-4 text-left text-sm leading-5 text-orca-ink-body"
        >
          {message || M.sessionExpiredMessage}
        </p>
        <div className="mt-6">
          <Link
            href={`${LOGIN_PATH}?reason=session_expired`}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-base font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
          >
            {M.loginButton}
          </Link>
        </div>
      </Card>
    );
  }

  if (variant === 'access_denied') {
    return (
      <Card className="mx-auto mt-6 max-w-[560px] text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-orca-status-error-bg">
          <Lock className="h-6 w-6 text-orca-status-error" strokeWidth={2} aria-hidden="true" />
        </span>
        <h1 className="mt-3 font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
          {M.accessDeniedTitle}
        </h1>
        <p
          role="alert"
          className="mt-3 rounded-xl border border-orca-status-error bg-orca-status-error-bg p-4 text-left text-sm leading-5 text-orca-ink-body"
        >
          {message || M.accessDeniedMessage}
        </p>
        <div className="mt-6">
          <Link
            href={PROFILE_PATH}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-base font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
          >
            {M.backToProfileButton}
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card className="mx-auto mt-6 max-w-[560px] text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-orca-status-error-bg">
        <AlertCircle className="h-6 w-6 text-orca-status-error" strokeWidth={2} aria-hidden="true" />
      </span>
      <h1 className="mt-3 font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
        {M.loadFailedTitle}
      </h1>
      <p
        role="alert"
        className="mt-3 rounded-xl border border-orca-status-error bg-orca-status-error-bg p-4 text-left text-sm leading-5 text-orca-ink-body"
      >
        {message || M.loadFailedMessage}
      </p>
      <div className="mt-6">
        <Button
          type="button"
          onClick={onReload}
          isLoading={isReloading}
          loadingText={M.loadingProfile}
          leftIcon={<RefreshCw className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
          className="w-full sm:w-auto"
        >
          {M.reloadButton}
        </Button>
      </div>
    </Card>
  );
}
