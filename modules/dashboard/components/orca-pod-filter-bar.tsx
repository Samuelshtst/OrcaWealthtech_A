'use client';

import * as React from 'react';
import { Clock, RefreshCw } from 'lucide-react';
import { Badge, Button, Card } from '@/shared/components/ui';
import { cn } from '@/shared/lib/utils';
import {
  formatOrcaPodWibTimestamp,
  ORCA_POD_ALL_COHORTS_VALUE,
  ORCA_POD_COPY as C,
  ORCA_POD_TENURE_OPTIONS,
} from '../constants/orca-pod';
import type {
  OrcaPodAuthorizedOrgOption,
  OrcaPodFilterSelection,
  OrcaPodFreshnessStatus,
  OrcaPodPeriodOption,
  OrcaPodTenureBand,
} from '../types/orca-pod';

interface OrcaPodFilterBarProps {
  selectedCompanyId: string;
  authorizedOrganizations: ReadonlyArray<OrcaPodAuthorizedOrgOption>;
  selectedFilter: OrcaPodFilterSelection;
  periodOptions: ReadonlyArray<OrcaPodPeriodOption>;
  availableFilterCohorts: ReadonlyArray<string>;
  filterRiskBlocked: boolean;
  sourceDataAsOf: string | null;
  freshnessStatus: OrcaPodFreshnessStatus;
  isLoading: boolean;
  onCompanyChange: (companyId: string) => void;
  onPeriodChange: (periodKey: string) => void;
  onCohortChange: (cohort: string) => void;
  onTenureChange: (tenureBand: OrcaPodTenureBand) => void;
  onReload: () => void;
}

/**
 * Panel filter Periode Laporan, Kelompok, Masa Kerja, tombol Muat Ulang Data,
 * dan indikator waktu pembaruan & kesegaran data (AC-4, A4, A6) sesuai wf23 & mo23.
 */
export function OrcaPodFilterBar({
  selectedCompanyId,
  authorizedOrganizations,
  selectedFilter,
  periodOptions,
  availableFilterCohorts,
  filterRiskBlocked,
  sourceDataAsOf,
  freshnessStatus,
  isLoading,
  onCompanyChange,
  onPeriodChange,
  onCohortChange,
  onTenureChange,
  onReload,
}: OrcaPodFilterBarProps) {
  const selectWrapperClass = (hasError: boolean) =>
    cn(
      'flex min-h-[48px] items-center rounded-orca-input border-[1.5px] bg-white px-3 transition-all',
      hasError
        ? 'border-orca-status-error focus-within:border-orca-status-error focus-within:ring-4 focus-within:ring-orca-status-error/20'
        : 'border-orca-border focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25',
      isLoading && 'bg-orca-surface-muted opacity-70'
    );

  const selectClass =
    'min-h-[46px] w-full bg-transparent text-sm font-medium text-orca-ink-heading outline-none disabled:cursor-not-allowed';

  const formattedUpdated = formatOrcaPodWibTimestamp(sourceDataAsOf);
  const showOrgSelector = authorizedOrganizations.length > 1;

  return (
    <Card className="p-4 sm:p-6">
      {showOrgSelector && (
        <div className="mb-4 pb-4 border-b border-orca-border-subtle">
          <label
            htmlFor="orca-pod-org"
            className="mb-2 block text-sm font-semibold text-orca-ink-heading"
          >
            {C.organizationLabel}
          </label>
          <div className={selectWrapperClass(false)}>
            <select
              id="orca-pod-org"
              value={selectedCompanyId}
              disabled={isLoading}
              onChange={(event) => onCompanyChange(event.target.value)}
              className={selectClass}
            >
              {authorizedOrganizations.map((org) => (
                <option key={org.companyId} value={org.companyId}>
                  {org.companyName}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
        <div>
          <label
            htmlFor="orca-pod-period"
            className="mb-2 block text-sm font-semibold text-orca-ink-heading"
          >
            {C.periodLabel}
          </label>
          <div className={selectWrapperClass(false)}>
            <select
              id="orca-pod-period"
              value={selectedFilter.periodKey}
              disabled={isLoading}
              onChange={(event) => onPeriodChange(event.target.value)}
              className={selectClass}
            >
              {periodOptions.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="orca-pod-cohort"
            className="mb-2 block text-sm font-semibold text-orca-ink-heading"
          >
            {C.cohortLabel}
          </label>
          <div className={selectWrapperClass(filterRiskBlocked)}>
            <select
              id="orca-pod-cohort"
              value={selectedFilter.cohort}
              disabled={isLoading}
              onChange={(event) => onCohortChange(event.target.value)}
              className={selectClass}
            >
              <option value={ORCA_POD_ALL_COHORTS_VALUE}>{C.allCohortsLabel}</option>
              {availableFilterCohorts.map((cohortName) => (
                <option key={cohortName} value={cohortName}>
                  {cohortName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="orca-pod-tenure"
            className="mb-2 block text-sm font-semibold text-orca-ink-heading"
          >
            {C.tenureLabel}
          </label>
          <div className={selectWrapperClass(filterRiskBlocked)}>
            <select
              id="orca-pod-tenure"
              value={selectedFilter.tenureBand}
              disabled={isLoading}
              onChange={(event) =>
                onTenureChange(event.target.value as OrcaPodTenureBand)
              }
              className={selectClass}
            >
              {ORCA_POD_TENURE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          onClick={onReload}
          isLoading={isLoading}
          loadingText={C.reloadingButton}
          leftIcon={<RefreshCw className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
          className="w-full text-sm lg:w-auto"
        >
          {C.reloadButton}
        </Button>
      </div>

      {/* Baris status waktu pembaruan data (AC-4 & A6) */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-orca-border-subtle pt-3 text-xs text-orca-ink-muted">
        <Clock className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>
          {C.updatedPrefix}{' '}
          <span className="font-medium text-orca-ink-body tabular-nums">
            {formattedUpdated}
          </span>
        </span>
        {!isLoading && sourceDataAsOf && (
          <Badge
            variant={freshnessStatus === 'fresh' ? 'success' : 'warning'}
            size="sm"
            className="normal-case tracking-normal gap-1.5"
          >
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                freshnessStatus === 'fresh'
                  ? 'bg-orca-status-success'
                  : 'bg-orca-status-warning'
              )}
              aria-hidden="true"
            />
            {freshnessStatus === 'fresh' ? C.freshBadge : C.staleBadge}
          </Badge>
        )}
      </div>
    </Card>
  );
}
