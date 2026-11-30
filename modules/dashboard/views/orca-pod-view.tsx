'use client';

import * as React from 'react';
import { Building2, RefreshCw } from 'lucide-react';
import { UserProfileMenu } from '@/modules/auth/components/user-profile-menu';
import { Badge, Button } from '@/shared/components/ui';
import { loadOrcaPodAction } from '../actions/orca-pod-action';
import { CompanyDashboardShell } from '../components/company-dashboard-shell';
import {
  DashboardBanner,
  type DashboardBannerTone,
} from '../components/dashboard-banner';
import { OrcaPodCohortChart } from '../components/orca-pod-cohort-chart';
import { OrcaPodFilterBar } from '../components/orca-pod-filter-bar';
import { OrcaPodGoalsDistributionCard } from '../components/orca-pod-goals-distribution-card';
import { OrcaPodKpiGrid } from '../components/orca-pod-kpi-grid';
import {
  OrcaPodDrilldownDeniedModal,
  OrcaPodInlineStateCard,
  OrcaPodLoadingSkeleton,
  OrcaPodStatusScreen,
  type OrcaPodStatusScreenKind,
} from '../components/orca-pod-status-screen';
import { COMPANY_PROGRAM_STATUS_BADGE } from '../constants/company-dashboard';
import {
  formatOrcaPodWibTimestamp,
  ORCA_POD_ALL_COHORTS_VALUE,
  ORCA_POD_COPY as C,
} from '../constants/orca-pod';
import type {
  OrcaPodFilterSelection,
  OrcaPodInitialState,
  OrcaPodTenureBand,
  OrcaPodWorkspaceData,
} from '../types/orca-pod';

interface OrcaPodViewProps {
  initialState: OrcaPodInitialState;
}

interface DynamicBannerState {
  tone: DashboardBannerTone;
  message: string;
  showRetry?: boolean;
}

function resolveDefaultStatusBanner(data: OrcaPodWorkspaceData): DynamicBannerState | null {
  if (data.filterRiskBlocked && data.filterRiskMessage) {
    return {
      tone: 'warning',
      message: data.filterRiskMessage,
    };
  }

  if (
    data.availabilityStatus === 'AVAILABLE' &&
    data.freshnessStatus === 'stale' &&
    data.sourceDataAsOf
  ) {
    return {
      tone: 'warning',
      message: `${C.staleBannerPrefix} ${formatOrcaPodWibTimestamp(data.sourceDataAsOf)}.`,
    };
  }

  if (data.privacySuppressionMessage) {
    return {
      tone: 'warning',
      message: data.privacySuppressionMessage,
    };
  }

  return null;
}

/**
 * Tampilan utama PB-23: Orca Pod — Dashboard Agregat Kesejahteraan Finansial.
 * Menerapkan seluruh state wf23 & mo23: Default, Loading, Empty, Success, A1..A8.
 */
export function OrcaPodView({ initialState }: OrcaPodViewProps) {
  const [data, setData] = React.useState<OrcaPodWorkspaceData | null>(
    initialState.kind === 'ready' ? initialState.data : null
  );
  const [statusScreen, setStatusScreen] = React.useState<
    'none' | OrcaPodStatusScreenKind
  >(() => (initialState.kind === 'ready' ? 'none' : initialState.kind));
  const [statusMessage, setStatusMessage] = React.useState<string | undefined>(() =>
    initialState.kind === 'ready' ? undefined : initialState.message
  );
  const [fallbackNav, setFallbackNav] = React.useState<{
    path?: string;
    label?: string;
  }>(() =>
    initialState.kind === 'unauthorized_org'
      ? { path: initialState.fallbackPath, label: initialState.fallbackLabel }
      : {}
  );

  const [isLoadingData, setIsLoadingData] = React.useState(false);
  const [hasInlineLoadError, setHasInlineLoadError] = React.useState(false);
  const [actionBanner, setActionBanner] = React.useState<DynamicBannerState | null>(null);
  const [drilldownModalMessage, setDrilldownModalMessage] = React.useState<string | null>(
    initialState.kind === 'ready'
      ? (initialState.data.blockedDrilldownMessage ?? null)
      : null
  );

  const shellUser =
    data?.user ??
    (initialState.kind === 'ready' ? initialState.data.user : initialState.sessionUser);

  const fetchOrcaPod = React.useCallback(
    async (
      nextParams: {
        companyId?: string;
        periodKey?: string;
        cohort?: string;
        tenureBand?: OrcaPodTenureBand;
      },
      options: { showSuccessBanner?: boolean } = {}
    ) => {
      if (isLoadingData) return;

      setIsLoadingData(true);
      setHasInlineLoadError(false);
      setActionBanner(null);

      try {
        const result = await loadOrcaPodAction({
          companyId: nextParams.companyId,
          periodKey: nextParams.periodKey,
          cohort: nextParams.cohort,
          tenureBand: nextParams.tenureBand,
        });

        if (result.ok) {
          setData(result.data);
          setStatusScreen('none');
          setStatusMessage(undefined);
          if (result.data.blockedDrilldownMessage) {
            setDrilldownModalMessage(result.data.blockedDrilldownMessage);
          }
          if (options.showSuccessBanner && result.data.availabilityStatus === 'AVAILABLE') {
            setActionBanner({
              tone: 'success',
              message: `${C.loadSuccessPrefix} ${formatOrcaPodWibTimestamp(
                result.data.sourceDataAsOf ?? result.data.computedAt
              )}.`,
            });
          }
          return;
        }

        if (result.code === 'UNAUTHENTICATED') {
          setStatusScreen('session_expired');
          setStatusMessage(result.message);
          return;
        }

        if (result.code === 'UNAUTHORIZED_ORG') {
          setFallbackNav({
            path: result.fallbackPath,
            label: result.fallbackLabel,
          });
          setStatusScreen('unauthorized_org');
          setStatusMessage(result.message);
          return;
        }

        if (result.code === 'FORBIDDEN_CROSS_ORG') {
          setStatusScreen('cross_org_forbidden');
          setStatusMessage(result.message);
          return;
        }

        // A8: Metrik gagal dimuat
        if (data) {
          setHasInlineLoadError(true);
          setActionBanner({
            tone: 'error',
            message: result.message || C.a8Banner,
            showRetry: true,
          });
        } else {
          setStatusScreen('load_failed');
          setStatusMessage(result.message || C.a8Banner);
        }
      } catch {
        if (data) {
          setHasInlineLoadError(true);
          setActionBanner({
            tone: 'error',
            message: C.a8Banner,
            showRetry: true,
          });
        } else {
          setStatusScreen('load_failed');
          setStatusMessage(C.a8Banner);
        }
      } finally {
        setIsLoadingData(false);
      }
    },
    [data, isLoadingData]
  );

  const handleCompanyChange = (nextCompanyId: string) => {
    if (!data) return;
    void fetchOrcaPod({
      companyId: nextCompanyId,
      periodKey: data.selectedFilter.periodKey,
      cohort: ORCA_POD_ALL_COHORTS_VALUE,
      tenureBand: 'all',
    });
  };

  const handlePeriodChange = (nextPeriodKey: string) => {
    if (!data) return;
    void fetchOrcaPod({
      companyId: data.organization.companyId,
      periodKey: nextPeriodKey,
      cohort: data.selectedFilter.cohort,
      tenureBand: data.selectedFilter.tenureBand,
    });
  };

  const handleCohortChange = (nextCohort: string) => {
    if (!data) return;
    void fetchOrcaPod({
      companyId: data.organization.companyId,
      periodKey: data.selectedFilter.periodKey,
      cohort: nextCohort,
      tenureBand: data.selectedFilter.tenureBand,
    });
  };

  const handleTenureChange = (nextTenureBand: OrcaPodTenureBand) => {
    if (!data) return;
    void fetchOrcaPod({
      companyId: data.organization.companyId,
      periodKey: data.selectedFilter.periodKey,
      cohort: data.selectedFilter.cohort,
      tenureBand: nextTenureBand,
    });
  };

  const handleReload = () => {
    if (!data) {
      void fetchOrcaPod({}, { showSuccessBanner: true });
      return;
    }
    void fetchOrcaPod(
      {
        companyId: data.organization.companyId,
        periodKey: data.selectedFilter.periodKey,
        cohort: data.selectedFilter.cohort,
        tenureBand: data.selectedFilter.tenureBand,
      },
      { showSuccessBanner: true }
    );
  };

  const handlePickLatestPeriod = () => {
    if (!data || data.periodOptions.length === 0) return;
    const latestKey = data.periodOptions[0].key;
    const fallbackFilter: OrcaPodFilterSelection = {
      periodKey: latestKey,
      cohort: ORCA_POD_ALL_COHORTS_VALUE,
      tenureBand: 'all',
    };
    void fetchOrcaPod({
      companyId: data.organization.companyId,
      ...fallbackFilter,
    });
  };

  const renderMain = () => {
    if (statusScreen !== 'none') {
      return (
        <OrcaPodStatusScreen
          kind={statusScreen}
          message={statusMessage}
          fallbackPath={fallbackNav.path}
          fallbackLabel={fallbackNav.label}
          isRetrying={isLoadingData}
          onRetry={handleReload}
        />
      );
    }

    if (!data) {
      return (
        <OrcaPodStatusScreen
          kind="load_failed"
          message={C.a8Banner}
          isRetrying={isLoadingData}
          onRetry={handleReload}
        />
      );
    }

    const programBadge = COMPANY_PROGRAM_STATUS_BADGE[data.organization.programStatus];
    const effectiveBanner = actionBanner ?? resolveDefaultStatusBanner(data);

    return (
      <div className="space-y-4">
        {/* Top bar desktop: Breadcrumb + User Profile Menu (sesuai mo23) */}
        <div className="hidden min-h-[48px] items-center justify-between lg:flex">
          <p className="text-sm text-orca-ink-muted">{C.breadcrumb}</p>
          <UserProfileMenu user={shellUser} />
        </div>

        {/* Header Halaman */}
        <header>
          <h1 className="font-heading text-[24px] font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
            {C.pageTitle}
          </h1>
          <p className="mt-1 text-sm text-orca-ink-body">{C.pageSubtitle}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orca-ink-heading">
              <Building2 className="h-4 w-4 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
              {data.organization.companyName}
            </span>
            <Badge variant={programBadge.tone} size="sm" className="normal-case tracking-normal">
              {programBadge.label}
            </Badge>
          </div>
        </header>

        {/* Banner Informasi Privasi Permanen (sesuai wf23 & mo23) */}
        <DashboardBanner tone="info" message={C.privacyNoticeBanner} className="mt-0" />

        {/* Banner Dinamis (Sukses / A3 / A4 / A6 / A8) */}
        {effectiveBanner && (
          <div className="space-y-2">
            <DashboardBanner
              tone={effectiveBanner.tone}
              message={effectiveBanner.message}
              className="mt-0"
            />
            {effectiveBanner.showRetry && (
              <Button
                type="button"
                variant="secondary"
                onClick={handleReload}
                isLoading={isLoadingData}
                loadingText={C.reloadingButton}
                leftIcon={<RefreshCw className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
                className="text-sm"
              >
                {C.retryButton}
              </Button>
            )}
          </div>
        )}

        {/* Filter Periode, Kelompok, Masa Kerja & Waktu Pembaruan */}
        <OrcaPodFilterBar
          selectedCompanyId={data.organization.companyId}
          authorizedOrganizations={data.authorizedOrganizations}
          selectedFilter={data.selectedFilter}
          periodOptions={data.periodOptions}
          availableFilterCohorts={data.cohortBreakdown.availableFilterCohorts}
          filterRiskBlocked={data.filterRiskBlocked}
          sourceDataAsOf={data.sourceDataAsOf}
          freshnessStatus={data.freshnessStatus}
          isLoading={isLoadingData}
          onCompanyChange={handleCompanyChange}
          onPeriodChange={handlePeriodChange}
          onCohortChange={handleCohortChange}
          onTenureChange={handleTenureChange}
          onReload={handleReload}
        />

        {/* Konten Metrik Utama */}
        {isLoadingData ? (
          <OrcaPodLoadingSkeleton />
        ) : data.availabilityStatus === 'EMPTY' ? (
          <OrcaPodInlineStateCard
            variant="empty"
            isRetrying={isLoadingData}
            onAction={handlePickLatestPeriod}
          />
        ) : data.availabilityStatus === 'SOURCE_UNAVAILABLE' ? (
          <OrcaPodInlineStateCard
            variant="unavailable"
            isRetrying={isLoadingData}
            onAction={handleReload}
          />
        ) : data.availabilityStatus === 'INSUFFICIENT_COHORT' && !data.filterRiskBlocked ? (
          <OrcaPodInlineStateCard
            variant="insufficient_cohort"
            isRetrying={isLoadingData}
            onAction={handleReload}
          />
        ) : (
          <div className="space-y-4">
            <OrcaPodKpiGrid
              participation={data.participation}
              contributionConsistency={data.contributionConsistency}
              hasLoadError={hasInlineLoadError}
              isMasked={data.filterRiskBlocked}
            />

            <OrcaPodCohortChart
              breakdown={data.cohortBreakdown}
              hasLoadError={hasInlineLoadError}
            />

            <OrcaPodGoalsDistributionCard
              goalsDistribution={data.goalsDistribution}
              filterRiskBlocked={data.filterRiskBlocked}
              hasLoadError={hasInlineLoadError}
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <CompanyDashboardShell user={shellUser} activeNav="orca_pod">
      {renderMain()}

      <OrcaPodDrilldownDeniedModal
        isOpen={drilldownModalMessage !== null}
        message={drilldownModalMessage ?? undefined}
        onClose={() => setDrilldownModalMessage(null)}
      />
    </CompanyDashboardShell>
  );
}
