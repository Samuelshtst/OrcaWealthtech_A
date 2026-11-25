'use client';

import * as React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import {
  formatWibDateTime,
  RDPU_COPY as C,
  RDPU_SYNC_STATUS_META,
} from '../constants/rdpu-catalog';
import type { RdpuSourceSyncStatus } from '../types/rdpu-catalog';

export function RdpuSyncStatusPill({ status }: { status: RdpuSourceSyncStatus }) {
  const meta = RDPU_SYNC_STATUS_META[status];
  const isUpToDate = meta.tone === 'success';

  return (
    <span
      className={
        isUpToDate
          ? 'inline-flex items-center gap-1.5 rounded-orca-pill border border-orca-status-success/30 bg-orca-status-success-bg px-3 py-1 text-xs font-semibold text-orca-ink-heading'
          : 'inline-flex items-center gap-1.5 rounded-orca-pill border border-orca-status-warning/40 bg-orca-status-warning-bg px-3 py-1 text-xs font-semibold text-orca-ink-heading'
      }
    >
      {isUpToDate ? (
        <CheckCircle2
          className="h-4 w-4 shrink-0 text-orca-status-success"
          strokeWidth={2}
          aria-hidden="true"
        />
      ) : (
        <AlertTriangle
          className="h-4 w-4 shrink-0 text-orca-status-warning"
          strokeWidth={2}
          aria-hidden="true"
        />
      )}
      <span>{meta.label}</span>
    </span>
  );
}

interface RdpuCatalogStatusCardProps {
  updatedAt: string | null;
  status: RdpuSourceSyncStatus;
  accountAccessNote: string;
}

export function RdpuCatalogStatusCard({
  updatedAt,
  status,
  accountAccessNote,
}: RdpuCatalogStatusCardProps) {
  return (
    <Card className="mt-4 flex flex-wrap items-center justify-between gap-3 p-4">
      <div className="space-y-1">
        <p className="flex items-center gap-2 text-sm text-orca-ink-body">
          <Clock className="h-4 w-4 shrink-0 text-orca-ink-muted" strokeWidth={2} aria-hidden="true" />
          <span>
            Diperbarui{' '}
            <strong className="font-semibold text-orca-ink-heading tabular-nums">
              {formatWibDateTime(updatedAt)}
            </strong>
          </span>
        </p>
        <p className="text-xs text-orca-ink-muted">{accountAccessNote}</p>
      </div>
      <RdpuSyncStatusPill status={status} />
    </Card>
  );
}

export type RdpuBannerTone = 'info' | 'warning' | 'error';

interface RdpuAlertBannerProps {
  tone: RdpuBannerTone;
  message: string;
  onRetry?: () => void;
  isRetrying?: boolean;
  className?: string;
}

export function RdpuAlertBanner({
  tone,
  message,
  onRetry,
  isRetrying = false,
  className = 'mt-4',
}: RdpuAlertBannerProps) {
  const styles: Record<
    RdpuBannerTone,
    { container: string; iconColor: string; Icon: typeof Info }
  > = {
    info: {
      container: 'border-orca-status-info bg-orca-status-info-bg',
      iconColor: 'text-orca-status-info',
      Icon: Info,
    },
    warning: {
      container: 'border-orca-status-warning bg-orca-status-warning-bg',
      iconColor: 'text-orca-status-warning',
      Icon: AlertTriangle,
    },
    error: {
      container: 'border-orca-status-error bg-orca-status-error-bg',
      iconColor: 'text-orca-status-error',
      Icon: AlertCircle,
    },
  };

  const { container, iconColor, Icon } = styles[tone];

  return (
    <div
      className={`${className} flex items-start gap-3 rounded-xl border p-4 text-sm text-orca-ink-body ${container}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} strokeWidth={2} aria-hidden="true" />
      <div className="flex-1">
        <p className="leading-5">{message}</p>
        {onRetry && (
          <Button
            type="button"
            variant="secondary"
            onClick={onRetry}
            isLoading={isRetrying}
            loadingText="Memuat ulang..."
            leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} />}
            className="mt-3 w-full sm:w-auto"
          >
            {C.retryButton}
          </Button>
        )}
      </div>
    </div>
  );
}

interface RdpuNeutralDisclaimerProps {
  showBoundaryNote?: boolean;
  className?: string;
}

/** Kotak disclaimer netral wajib pada katalog & detail produk (AC-4, wf15, mo15). */
export function RdpuNeutralDisclaimer({
  showBoundaryNote = false,
  className = 'mt-4',
}: RdpuNeutralDisclaimerProps) {
  return (
    <div
      className={`${className} flex items-start gap-2.5 rounded-xl border border-orca-status-info/25 bg-orca-status-info-bg p-3.5 text-xs leading-5 text-orca-status-info`}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
      <div className="space-y-1">
        <p className="font-medium">{C.neutralDisclaimer}</p>
        {showBoundaryNote && <p className="text-orca-ink-body">{C.boundaryNotice}</p>}
      </div>
    </div>
  );
}
