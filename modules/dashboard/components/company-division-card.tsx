'use client';

import * as React from 'react';
import { AlertCircle, Loader2, Lock, RefreshCw } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { COMPANY_DASHBOARD_COPY as C } from '../constants/company-dashboard';
import type { CompanyDivisionSummary } from '../types/company-dashboard';

interface CompanyDivisionCardProps {
  divisions: CompanyDivisionSummary;
  isReloading: boolean;
  onReload: () => void;
}

/**
 * Kartu Partisipasi per Divisi sesuai wf11 & mo11:
 * - Mendukung perlindungan kelompok kecil ("Lainnya*" + ikon Lock — AC-3 / AF-03).
 * - Mendukung penyembunyian penuh bila seluruh kelompok di bawah ambang privasi.
 * - Mendukung kegagalan parsial (EF-01) dengan tombol "Muat Ulang" lokal.
 */
export function CompanyDivisionCard({
  divisions,
  isReloading,
  onReload,
}: CompanyDivisionCardProps) {
  if (divisions.status === 'empty') {
    return null;
  }

  if (isReloading) {
    return (
      <div
        aria-busy="true"
        aria-label="Memuat partisipasi per divisi"
        className="h-48 animate-pulse rounded-orca-card bg-orca-border-subtle"
      />
    );
  }

  if (divisions.status === 'unavailable') {
    return (
      <section
        aria-labelledby="company-division-heading"
        className="rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 shadow-orca-card"
      >
        <h2
          id="company-division-heading"
          className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
        >
          {C.divisionCardTitle}
        </h2>
        <div
          role="alert"
          className="mt-4 rounded-orca-btn border-[1.5px] border-orca-status-error bg-orca-status-error-bg p-4 text-center"
        >
          <AlertCircle
            className="mx-auto h-6 w-6 text-orca-status-error"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p className="mt-2 text-sm text-orca-ink-body">
            {divisions.errorMessage ?? C.partialErrorMessage}
          </p>
          <button
            type="button"
            onClick={onReload}
            className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-6 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
          >
            {isReloading ? (
              <Loader2 className="h-5 w-5 animate-spin" strokeWidth={2} aria-hidden="true" />
            ) : (
              <RefreshCw className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            )}
            <span>{C.reloadButton}</span>
          </button>
        </div>
      </section>
    );
  }

  if (divisions.status === 'suppressed_all') {
    return (
      <section
        aria-labelledby="company-division-heading"
        className="rounded-orca-card border border-orca-accent bg-orca-surface-card p-6 shadow-orca-card"
      >
        <h2
          id="company-division-heading"
          className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
        >
          {C.divisionCardTitle}
        </h2>
        <div className="mt-4 flex items-start gap-3 rounded-orca-btn border border-orca-border-subtle bg-orca-surface-muted p-4 text-sm text-orca-ink-body">
          <Lock
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-secondary"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div>
            <p>{C.divisionHiddenAllNote}</p>
            <p className="mt-1 text-xs text-orca-ink-muted">{C.divisionPrivacyFootnote}</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="company-division-heading"
      className={cn(
        'rounded-orca-card border bg-orca-surface-card p-6 shadow-orca-card',
        divisions.hasPrivacySuppression ? 'border-orca-accent' : 'border-orca-border-subtle'
      )}
    >
      <h2
        id="company-division-heading"
        className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
      >
        {C.divisionCardTitle}
      </h2>

      <ul className="mt-4 grid gap-3">
        {divisions.items.map((item) => (
          <li
            key={item.label}
            className="grid grid-cols-[minmax(110px,140px)_1fr_44px] items-center gap-3 text-sm"
          >
            <span
              className={cn(
                'flex items-center gap-1.5 truncate',
                item.isSuppressedGroup ? 'text-orca-ink-muted' : 'text-orca-ink-heading'
              )}
              title={item.label}
            >
              <span className="truncate">{item.label}</span>
              {item.isSuppressedGroup && (
                <Lock
                  className="h-4 w-4 shrink-0 text-orca-ink-muted"
                  strokeWidth={2}
                  aria-label="Data digabung demi privasi"
                />
              )}
            </span>

            <span
              className="h-2 overflow-hidden rounded-orca-pill bg-orca-border-subtle"
              aria-hidden="true"
            >
              <span
                className={cn(
                  'block h-full rounded-orca-pill transition-all',
                  item.isSuppressedGroup ? 'bg-orca-border' : 'bg-orca-secondary'
                )}
                style={{ width: `${item.barPercentage}%` }}
              />
            </span>

            <span className="text-right font-semibold text-orca-ink-heading tabular-nums">
              {item.count.toLocaleString('id-ID')}
            </span>
          </li>
        ))}
      </ul>

      {divisions.hasHiddenSmallGroup && (
        <p className="mt-3 text-xs leading-4 text-orca-ink-muted">
          {C.divisionHiddenRemainderNote}
        </p>
      )}

      <p className="mt-4 flex items-start gap-2 text-xs leading-4 text-orca-ink-muted">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>{C.divisionPrivacyFootnote}</span>
      </p>
    </section>
  );
}
