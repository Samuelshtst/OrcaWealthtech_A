'use client';

import * as React from 'react';
import { AlertCircle, CheckCircle2, Clock, Loader2, RefreshCw } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import {
  COMPANY_DASHBOARD_COPY as C,
  COMPANY_PROGRAM_STATUS_BADGE,
} from '../constants/company-dashboard';
import { formatWibDateTime } from '../constants/employee-dashboard';
import type { CompanyOrganizationSummary } from '../types/company-dashboard';

interface CompanyProgramStatusCardProps {
  organization: CompanyOrganizationSummary;
  isEmptyData: boolean;
  isReloading: boolean;
  onReload: () => void;
}

const PILL_STYLES = {
  success: {
    container: 'bg-orca-status-success-bg text-orca-ink-body',
    iconColor: 'text-orca-status-success',
    Icon: CheckCircle2,
  },
  warning: {
    container: 'bg-orca-status-warning-bg text-orca-ink-body',
    iconColor: 'text-orca-status-warning',
    Icon: Clock,
  },
  error: {
    container: 'bg-orca-status-error-bg text-orca-ink-body',
    iconColor: 'text-orca-status-error',
    Icon: AlertCircle,
  },
} as const;

/**
 * Kartu Status Program Perusahaan sesuai wf11 & mo11:
 * Menampilkan nama perusahaan dalam kewenangan admin, pil status program,
 * waktu pembaruan terakhir (WIB), serta tombol "Muat Ulang" (min-h-[48px]).
 */
export function CompanyProgramStatusCard({
  organization,
  isEmptyData,
  isReloading,
  onReload,
}: CompanyProgramStatusCardProps) {
  const effectiveBadgeKey =
    isEmptyData && organization.programStatus !== 'suspended'
      ? 'unavailable'
      : organization.programStatus;
  const badgeMeta = COMPANY_PROGRAM_STATUS_BADGE[effectiveBadgeKey];
  const pillStyle = PILL_STYLES[badgeMeta.tone];
  const StatusIcon = pillStyle.Icon;

  const updatedText =
    isEmptyData || !organization.lastUpdatedAt
      ? C.noUpdateYet
      : `${C.updatedPrefix} ${formatWibDateTime(organization.lastUpdatedAt)}`;

  return (
    <section
      aria-labelledby="company-program-status-heading"
      className="flex flex-col gap-4 rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 shadow-orca-card sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h2
          id="company-program-status-heading"
          className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
        >
          {C.programStatusCardTitle}
        </h2>
        <dl className="mt-3 grid gap-2 text-sm">
          <div>
            <dt className="inline text-orca-ink-muted">{C.companyLabel}</dt>{' '}
            <dd className="inline text-base font-medium text-orca-ink-heading">
              {organization.companyName}
            </dd>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <dt className="text-orca-ink-muted">{C.programLabel}</dt>
            <dd>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-orca-pill px-3 py-1 text-xs font-semibold',
                  pillStyle.container
                )}
              >
                <StatusIcon
                  className={cn('h-4 w-4', pillStyle.iconColor)}
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>{badgeMeta.label}</span>
              </span>
            </dd>
          </div>
          <div className="flex items-center gap-2 text-xs text-orca-ink-muted">
            <Clock className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{updatedText}</span>
          </div>
        </dl>
      </div>

      <button
        type="button"
        disabled={isReloading}
        onClick={onReload}
        className="inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-6 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
      >
        {isReloading ? (
          <Loader2 className="h-5 w-5 animate-spin" strokeWidth={2} aria-hidden="true" />
        ) : (
          <RefreshCw className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        )}
        <span>{C.reloadButton}</span>
      </button>
    </section>
  );
}
