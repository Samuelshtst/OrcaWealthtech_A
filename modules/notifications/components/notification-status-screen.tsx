'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Info,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { NOTIFICATION_COPY as C, NOTIFICATIONS_PATH } from '../constants/notification';

export function NotificationListSkeleton() {
  return (
    <div className="space-y-3" aria-live="polite" aria-busy="true">
      <p className="text-sm text-orca-ink-muted">{C.loadingMessage}</p>
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="h-24 animate-pulse rounded-orca-card bg-orca-border-subtle"
        />
      ))}
    </div>
  );
}

interface NotificationExternalFailureBannerProps {
  message?: string;
}

/**
 * Banner info/warning A6 sesuai wf24 & mo24 ketika pengiriman kanal eksternal gagal,
 * sementara notifikasi tetap tersedia di Pusat Pemberitahuan.
 */
export function NotificationExternalFailureBanner({
  message = C.externalDeliveryFailedBanner,
}: NotificationExternalFailureBannerProps) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-orca-card border-2 border-orca-status-info bg-orca-status-info-bg p-4 text-sm text-orca-ink-body"
    >
      <Info
        className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
        strokeWidth={2}
        aria-hidden="true"
      />
      <p className="font-medium text-orca-ink-heading">{message}</p>
    </div>
  );
}

interface NotificationEmptyStateCardProps {
  variant: 'all' | 'unread' | 'category';
  dashboardHref: string;
  onShowAll?: () => void;
}

export function NotificationEmptyStateCard({
  variant,
  dashboardHref,
  onShowAll,
}: NotificationEmptyStateCardProps) {
  const isUnread = variant === 'unread';
  const isCategory = variant === 'category';

  return (
    <Card className="border-2 border-orca-border-subtle p-8 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orca-status-info-bg text-orca-status-info">
        {isUnread ? (
          <CheckCircle2 className="h-6 w-6 text-orca-status-success" strokeWidth={2} aria-hidden="true" />
        ) : (
          <Bell className="h-6 w-6 text-orca-status-info" strokeWidth={2} aria-hidden="true" />
        )}
      </div>
      <h3 className="mt-4 font-heading text-lg font-semibold text-orca-ink-heading">
        {isUnread
          ? C.emptyUnreadTitle
          : isCategory
            ? C.emptyCategoryTitle
            : C.emptyAllTitle}
      </h3>
      {!isUnread && (
        <p className="mx-auto mt-1.5 max-w-md text-sm text-orca-ink-body">
          {isCategory ? C.emptyCategoryDescription : C.emptyAllDescription}
        </p>
      )}
      <div className="mt-5 flex justify-center">
        {isUnread || isCategory ? (
          <Button type="button" variant="primary" onClick={onShowAll}>
            {C.emptyUnreadCta}
          </Button>
        ) : (
          <Link
            href={dashboardHref}
            className="inline-flex min-h-[48px] items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            {C.emptyAllCta}
          </Link>
        )}
      </div>
    </Card>
  );
}

interface NotificationLoadErrorCardProps {
  message?: string;
  isRetrying?: boolean;
  onRetry: () => void;
}

/**
 * Status A10: Gagal memuat Pusat Pemberitahuan dengan tombol Coba Lagi.
 */
export function NotificationLoadErrorCard({
  message = C.loadFailedMessage,
  isRetrying = false,
  onRetry,
}: NotificationLoadErrorCardProps) {
  return (
    <Card
      role="alert"
      className="border-2 border-orca-status-error bg-white p-8 text-center"
    >
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orca-status-error-bg text-orca-status-error">
        <AlertCircle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
      </div>
      <p className="mx-auto mt-4 max-w-md text-sm font-medium text-orca-ink-heading">
        {message}
      </p>
      <div className="mt-5 flex justify-center">
        <Button
          type="button"
          variant="primary"
          isLoading={isRetrying}
          loadingText="Memuat ulang..."
          leftIcon={<RefreshCw className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
          onClick={onRetry}
        >
          {C.retryLabel}
        </Button>
      </div>
    </Card>
  );
}

interface NotificationStatusPageCardProps {
  kind: 'session_expired' | 'detail_unavailable' | 'access_denied' | 'not_owner';
  message?: string;
}

/**
 * Layar status penuh untuk A1 (Sesi berakhir), A8 (Detail tidak tersedia),
 * A9 (Akses detail ditolak), dan A11 (Notifikasi milik orang lain) sesuai wf24 & mo24.
 */
export function NotificationStatusPageCard({
  kind,
  message,
}: NotificationStatusPageCardProps) {
  const config = {
    session_expired: {
      icon: Lock,
      toneBg: 'bg-orca-status-warning-bg',
      toneText: 'text-orca-status-warning',
      title: C.sessionExpiredTitle,
      body: message ?? C.sessionExpiredMessage,
      ctaLabel: C.loginCtaLabel,
      ctaHref: `${LOGIN_PATH}?reason=session_expired`,
    },
    detail_unavailable: {
      icon: AlertCircle,
      toneBg: 'bg-orca-status-warning-bg',
      toneText: 'text-orca-status-warning',
      title: C.detailUnavailableTitle,
      body: message ?? C.detailUnavailableMessage,
      ctaLabel: C.backToNotificationsLabel,
      ctaHref: NOTIFICATIONS_PATH,
    },
    access_denied: {
      icon: Lock,
      toneBg: 'bg-orca-status-error-bg',
      toneText: 'text-orca-status-error',
      title: C.accessDeniedTitle,
      body: message ?? C.accessDeniedMessage,
      ctaLabel: C.backToNotificationsLabel,
      ctaHref: NOTIFICATIONS_PATH,
    },
    not_owner: {
      icon: AlertCircle,
      toneBg: 'bg-orca-status-error-bg',
      toneText: 'text-orca-status-error',
      title: C.notOwnerTitle,
      body: message ?? C.notOwnerMessage,
      ctaLabel: C.backToNotificationsLabel,
      ctaHref: NOTIFICATIONS_PATH,
    },
  }[kind];

  const IconComponent = config.icon;

  return (
    <Card className="mx-auto mt-8 max-w-[520px] border-2 border-orca-border-subtle p-8 text-center">
      <div
        className={`mx-auto grid h-14 w-14 place-items-center rounded-full ${config.toneBg} ${config.toneText}`}
      >
        <IconComponent className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
      </div>
      <h2 className="mt-4 font-heading text-2xl font-bold text-orca-ink-heading">
        {config.title}
      </h2>
      <p className="mt-2 text-sm text-orca-ink-body">{config.body}</p>
      <Link
        href={config.ctaHref}
        className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-base font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
      >
        {config.ctaLabel}
      </Link>
    </Card>
  );
}
