import * as React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';

export type DashboardBannerTone = 'info' | 'warning' | 'error' | 'success';

interface DashboardBannerProps {
  tone: DashboardBannerTone;
  message: string;
  className?: string;
}

const BANNER_STYLE: Record<
  DashboardBannerTone,
  {
    container: string;
    iconColor: string;
    Icon: LucideIcon;
  }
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
  success: {
    container: 'border-orca-status-success bg-orca-status-success-bg',
    iconColor: 'text-orca-status-success',
    Icon: CheckCircle2,
  },
};

/**
 * Banner status untuk AF-03 (data belum diperbarui), pintasan ditolak, dan info langkah awal.
 */
export function DashboardBanner({ tone, message, className }: DashboardBannerProps) {
  const { container, iconColor, Icon } = BANNER_STYLE[tone];

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'mt-4 flex items-start gap-3 rounded-orca-btn border p-4 text-sm leading-5 text-orca-ink-body',
        container,
        className
      )}
    >
      <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', iconColor)} strokeWidth={2} aria-hidden />
      <p>{message}</p>
    </div>
  );
}
