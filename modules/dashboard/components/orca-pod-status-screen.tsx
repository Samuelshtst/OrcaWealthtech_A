'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  Clock,
  Loader2,
  Lock,
  PieChart,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { Button, Card, Modal } from '@/shared/components/ui';
import { cn } from '@/shared/lib/utils';
import { COMPANY_DASHBOARD_PATH } from '../constants/company-dashboard';
import { ORCA_POD_COPY as C } from '../constants/orca-pod';

/**
 * Skeleton Loading PB-23 sesuai wf23 & mo23 ("Memuat data agregat program...").
 */
export function OrcaPodLoadingSkeleton() {
  return (
    <div className="space-y-4">
      <p className="flex items-center gap-2 text-sm text-orca-ink-muted" role="status">
        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
        <span>{C.loadingText}</span>
      </p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true">
        {[1, 2, 3, 4].map((idx) => (
          <Card key={idx} className="space-y-3 p-5">
            <div className="h-4 w-2/3 animate-pulse rounded-lg bg-orca-border-subtle" />
            <div className="h-10 w-1/2 animate-pulse rounded-lg bg-orca-border-subtle" />
            <div className="h-3 w-3/4 animate-pulse rounded-lg bg-orca-border-subtle" />
          </Card>
        ))}
      </div>

      <Card className="space-y-4 p-6" aria-busy="true">
        <div className="h-5 w-1/3 animate-pulse rounded-lg bg-orca-border-subtle" />
        <div className="h-12 w-full animate-pulse rounded-lg bg-orca-border-subtle" />
        <div className="h-12 w-full animate-pulse rounded-lg bg-orca-border-subtle" />
        <div className="h-12 w-full animate-pulse rounded-lg bg-orca-border-subtle" />
      </Card>
    </div>
  );
}

export type OrcaPodStatusScreenKind =
  | 'session_expired'
  | 'unauthorized_org'
  | 'cross_org_forbidden'
  | 'load_failed';

interface OrcaPodStatusScreenProps {
  kind: OrcaPodStatusScreenKind;
  message?: string;
  fallbackPath?: string;
  fallbackLabel?: string;
  isRetrying?: boolean;
  onRetry?: () => void;
}

/**
 * Layar status penuh PB-23 sesuai wf23 & mo23:
 * - A1: Sesi Berakhir -> Masuk ke Akun
 * - A2: Admin tidak berwenang / lintas organisasi -> Kembali ke Dashboard
 * - A8: Gangguan penuh -> Coba Lagi
 */
export function OrcaPodStatusScreen({
  kind,
  message,
  fallbackPath,
  fallbackLabel,
  isRetrying = false,
  onRetry,
}: OrcaPodStatusScreenProps) {
  const config = {
    session_expired: {
      Icon: Lock,
      title: C.a1Title,
      defaultMessage: C.a1Message,
    },
    unauthorized_org: {
      Icon: ShieldCheck,
      title: C.a2Title,
      defaultMessage: C.a2Message,
    },
    cross_org_forbidden: {
      Icon: ShieldCheck,
      title: C.a2Title,
      defaultMessage: C.a2Message,
    },
    load_failed: {
      Icon: AlertCircle,
      title: 'Metrik Gagal Dimuat',
      defaultMessage: C.a8Banner,
    },
  }[kind];

  const { Icon, title, defaultMessage } = config;
  const targetDashboardPath = fallbackPath ?? COMPANY_DASHBOARD_PATH;
  const targetDashboardLabel = fallbackLabel ? `Ke ${fallbackLabel}` : C.a2Button;

  return (
    <Card className="mx-auto mt-6 max-w-[520px] py-10 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orca-status-error-bg">
        <Icon
          className="h-6 w-6 text-orca-status-error"
          strokeWidth={2}
          aria-hidden="true"
        />
      </div>

      <h2 className="mt-4 font-heading text-xl font-bold text-orca-ink-heading">{title}</h2>
      <p className="mt-2 mb-6 text-sm text-orca-ink-body" role="alert">
        {message ?? defaultMessage}
      </p>

      {kind === 'session_expired' && (
        <Link
          href={`${LOGIN_PATH}?reason=session_expired`}
          className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/40 sm:w-auto"
        >
          {C.a1Button}
        </Link>
      )}

      {(kind === 'unauthorized_org' || kind === 'cross_org_forbidden') && (
        <Link
          href={targetDashboardPath}
          className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/40 sm:w-auto"
        >
          {targetDashboardLabel}
        </Link>
      )}

      {kind === 'load_failed' && (
        <Button
          type="button"
          variant="primary"
          onClick={onRetry}
          isLoading={isRetrying}
          loadingText={C.reloadingButton}
          leftIcon={<RefreshCw className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
          className="w-full sm:w-auto"
        >
          {C.retryButton}
        </Button>
      )}
    </Card>
  );
}

interface OrcaPodInlineStateCardProps {
  variant: 'empty' | 'unavailable' | 'insufficient_cohort';
  isRetrying?: boolean;
  onAction?: () => void;
}

/**
 * Kartu status in-page untuk Empty State, A5 (Data Belum Tersedia), dan populasi di bawah ambang privasi.
 */
export function OrcaPodInlineStateCard({
  variant,
  isRetrying = false,
  onAction,
}: OrcaPodInlineStateCardProps) {
  const cfg = {
    empty: {
      Icon: PieChart,
      iconBg: 'bg-orca-surface-muted',
      iconColor: 'text-orca-ink-muted',
      title: C.emptyTitle,
      description: C.emptyDescription,
      buttonLabel: C.emptyAction,
      buttonVariant: 'secondary' as const,
    },
    unavailable: {
      Icon: Clock,
      iconBg: 'bg-orca-status-warning-bg',
      iconColor: 'text-orca-status-warning',
      title: C.unavailableTitle,
      description: C.unavailableDescription,
      buttonLabel: C.retryButton,
      buttonVariant: 'primary' as const,
    },
    insufficient_cohort: {
      Icon: Lock,
      iconBg: 'bg-orca-status-warning-bg',
      iconColor: 'text-orca-status-warning',
      title: C.insufficientCohortTitle,
      description: C.insufficientCohortDescription,
      buttonLabel: C.reloadButton,
      buttonVariant: 'secondary' as const,
    },
  }[variant];

  const { Icon, iconBg, iconColor, title, description, buttonLabel, buttonVariant } = cfg;

  return (
    <Card className="py-10 text-center">
      <div
        className={cn(
          'mx-auto flex h-14 w-14 items-center justify-center rounded-full',
          iconBg
        )}
      >
        <Icon className={cn('h-6 w-6', iconColor)} strokeWidth={2} aria-hidden="true" />
      </div>
      <h2 className="mt-4 font-heading text-lg font-semibold text-orca-ink-heading">
        {title}
      </h2>
      <p className="mx-auto mt-1 mb-5 max-w-md text-sm text-orca-ink-body">{description}</p>
      {onAction && (
        <Button
          type="button"
          variant={buttonVariant}
          onClick={onAction}
          isLoading={isRetrying}
          loadingText={C.reloadingButton}
          className="mx-auto w-full sm:w-auto"
        >
          {buttonLabel}
        </Button>
      )}
    </Card>
  );
}

interface OrcaPodDrilldownDeniedModalProps {
  isOpen: boolean;
  message?: string;
  onClose: () => void;
}

/**
 * Modal peringatan A7 (AC-3) saat terdeteksi upaya drill-down ke identitas, saldo, atau transaksi individu.
 */
export function OrcaPodDrilldownDeniedModal({
  isOpen,
  message,
  onClose,
}: OrcaPodDrilldownDeniedModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={C.a7Title}
      description={message ?? C.a7Message}
      confirmText={C.a7Button}
      cancelText=""
      onConfirm={onClose}
      icon={
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-orca-status-warning-bg text-orca-status-warning">
          <AlertTriangle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </div>
      }
    />
  );
}
