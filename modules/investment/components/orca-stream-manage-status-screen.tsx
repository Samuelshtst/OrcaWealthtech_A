'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  FileSearch,
  Loader2,
  Lock,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { ORCA_STREAM_PATH } from '../constants/orca-stream';
import { ORCA_STREAM_MANAGE_COPY as M } from '../constants/orca-stream-manage';

export type OrcaStreamManageStatusScreenKind =
  | 'session_expired'
  | 'inactive_account'
  | 'forbidden'
  | 'not_found'
  | 'load_failed';

interface OrcaStreamManageStatusScreenProps {
  kind: OrcaStreamManageStatusScreenKind;
  message?: string;
  reasonDetail?: string;
  actionHref?: string;
  actionLabel?: string;
  onRetry?: () => void;
  isRetrying?: boolean;
}

/** Skeleton pemuatan halaman PB-18 sesuai wf18 & mo18 ("Memuat instruksi Anda..."). */
export function OrcaStreamManageSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-4">
      <div>
        <h1 className="font-heading text-2xl font-bold leading-8 tracking-tight text-orca-ink-heading lg:text-[28px] lg:leading-9">
          {M.pageTitle}
        </h1>
        <p className="mt-2 flex items-center gap-2 text-sm text-orca-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
          <span>{M.loadingText}</span>
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <Card className="space-y-3">
          <div className="h-6 w-1/2 animate-pulse rounded-lg bg-orca-border-subtle" />
          <div className="h-12 w-full animate-pulse rounded-lg bg-orca-border-subtle" />
          <div className="h-12 w-full animate-pulse rounded-lg bg-orca-border-subtle" />
          <div className="h-12 w-3/4 animate-pulse rounded-lg bg-orca-border-subtle" />
        </Card>
        <Card className="space-y-3">
          <div className="h-6 w-1/2 animate-pulse rounded-lg bg-orca-border-subtle" />
          <div className="h-12 w-full animate-pulse rounded-lg bg-orca-border-subtle" />
          <div className="h-12 w-full animate-pulse rounded-lg bg-orca-border-subtle" />
          <div className="h-12 w-3/4 animate-pulse rounded-lg bg-orca-border-subtle" />
        </Card>
      </div>
    </div>
  );
}

/** Layar status penuh untuk AF-01, AF-02, instruksi tidak ditemukan, & gagal muat EF-01. */
export function OrcaStreamManageStatusScreen({
  kind,
  message,
  reasonDetail,
  actionHref,
  actionLabel,
  onRetry,
  isRetrying = false,
}: OrcaStreamManageStatusScreenProps) {
  if (kind === 'session_expired' || kind === 'inactive_account') {
    const isInactive = kind === 'inactive_account';
    return (
      <Card className="mx-auto mt-6 max-w-[520px] py-10 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orca-status-error-bg text-orca-status-error">
          <Lock className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-heading text-xl font-bold text-orca-ink-heading">
          {isInactive ? 'Akun Belum Aktif' : M.af01Title}
        </h1>
        <p role="alert" className="mt-2 text-sm text-orca-ink-body">
          {message ?? M.af01Message}
        </p>
        <Link
          href={isInactive ? (actionHref ?? PROFILE_PATH) : `${LOGIN_PATH}?reason=session_expired`}
          className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/40"
        >
          {isInactive ? (actionLabel ?? 'Lihat Profil Saya') : M.af01Button}
        </Link>
      </Card>
    );
  }

  if (kind === 'forbidden') {
    return (
      <Card className="mx-auto mt-6 max-w-[560px] py-10 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orca-status-error-bg text-orca-status-error">
          <ShieldAlert className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-heading text-2xl font-bold text-orca-ink-heading">
          {M.af02Title}
        </h1>
        <p role="alert" className="mx-auto mt-2 max-w-md text-sm text-orca-ink-body">
          {message ?? M.af02Message}
        </p>
        {reasonDetail && (
          <p className="mx-auto mt-2 max-w-md text-xs text-orca-ink-muted">{reasonDetail}</p>
        )}
        <Link
          href={actionHref ?? ORCA_STREAM_PATH}
          className="mt-6 inline-flex min-h-[48px] w-full max-w-[320px] items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/40"
        >
          {actionLabel ?? M.af02Button}
        </Link>
      </Card>
    );
  }

  if (kind === 'not_found') {
    return (
      <Card className="mx-auto mt-6 max-w-[560px] py-10 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orca-surface-muted text-orca-secondary">
          <FileSearch className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-heading text-2xl font-bold text-orca-ink-heading">
          {M.notFoundTitle}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-orca-ink-body">
          {message ?? M.notFoundMessage}
        </p>
        <Link
          href={ORCA_STREAM_PATH}
          className="mt-6 inline-flex min-h-[48px] w-full max-w-[320px] items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/40"
        >
          {M.af02Button}
        </Link>
      </Card>
    );
  }

  return (
    <Card className="mx-auto mt-6 max-w-[520px] py-8 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orca-status-error-bg text-orca-status-error">
        <AlertCircle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
      </span>
      <h1 className="mt-4 font-heading text-xl font-bold text-orca-ink-heading">
        Gagal Memuat Instruksi
      </h1>
      <p role="alert" className="mt-2 text-sm text-orca-ink-body">
        {message ?? M.ef01LoadBanner}
      </p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {onRetry && (
          <Button
            type="button"
            variant="primary"
            onClick={onRetry}
            isLoading={isRetrying}
            loadingText="Memuat ulang..."
            leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />}
            className="w-full"
          >
            Coba Lagi
          </Button>
        )}
        <Link
          href={ORCA_STREAM_PATH}
          className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          {M.af02Button}
        </Link>
      </div>
    </Card>
  );
}
