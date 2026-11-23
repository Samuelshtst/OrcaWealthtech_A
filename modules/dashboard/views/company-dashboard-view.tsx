'use client';

import * as React from 'react';
import { ShieldCheck } from 'lucide-react';
import {
  reloadCompanyDashboardAction,
  reloadCompanyDivisionsAction,
} from '../actions/company-dashboard-action';
import { CompanyDashboardShell } from '../components/company-dashboard-shell';
import {
  CompanyDashboardLoadingSkeleton,
  CompanyDashboardStatusScreen,
  type CompanyDashboardStatusScreenKind,
} from '../components/company-dashboard-status-screen';
import { CompanyDivisionCard } from '../components/company-division-card';
import { CompanyMetricsGrid } from '../components/company-metrics-grid';
import { CompanyProgramStatusCard } from '../components/company-program-status-card';
import {
  DashboardBanner,
  type DashboardBannerTone,
} from '../components/dashboard-banner';
import { COMPANY_DASHBOARD_COPY as C } from '../constants/company-dashboard';
import type {
  CompanyDashboardData,
  CompanyDashboardInitialState,
} from '../types/company-dashboard';

interface CompanyDashboardViewProps {
  initialState: CompanyDashboardInitialState;
}

interface BannerState {
  tone: DashboardBannerTone;
  message: string;
}

function resolveDefaultBanner(data: CompanyDashboardData): BannerState | null {
  if (data.blockedIndividualAccessMessage) {
    return {
      tone: 'error',
      message: data.blockedIndividualAccessMessage,
    };
  }

  if (
    !data.metrics.isEmpty &&
    (data.divisions.status === 'ready' || data.divisions.status === 'suppressed_all') &&
    data.divisions.hasPrivacySuppression
  ) {
    return {
      tone: 'info',
      message: C.divisionPrivacyBanner,
    };
  }

  return null;
}

/**
 * Tampilan utama Dashboard Perusahaan (PB-11).
 * Mengelola seluruh skenario AC-1..AC-4, AF-01..AF-04, dan EF-01..EF-03
 * sesuai wf11-dashboard-perusahaan.md & mo11-dashboard-perusahaan.html.
 */
export function CompanyDashboardView({ initialState }: CompanyDashboardViewProps) {
  const [data, setData] = React.useState<CompanyDashboardData | null>(
    initialState.kind === 'ready' ? initialState.data : null
  );
  const [statusScreen, setStatusScreen] = React.useState<
    'none' | 'loading' | CompanyDashboardStatusScreenKind
  >(() => {
    if (initialState.kind === 'ready') return 'none';
    return initialState.kind;
  });
  const [statusMessage, setStatusMessage] = React.useState<string | undefined>(() => {
    if (initialState.kind === 'ready') return undefined;
    return initialState.message;
  });
  const [fallbackNav, setFallbackNav] = React.useState<{
    path?: string;
    label?: string;
  }>(() =>
    initialState.kind === 'unauthorized_org'
      ? { path: initialState.fallbackPath, label: initialState.fallbackLabel }
      : {}
  );

  const [actionBanner, setActionBanner] = React.useState<BannerState | null>(null);
  const [isReloadingAll, setIsReloadingAll] = React.useState(false);
  const [isReloadingDivisions, setIsReloadingDivisions] = React.useState(false);

  const shellUser =
    data?.user ??
    (initialState.kind === 'ready' ? initialState.data.user : initialState.sessionUser);

  const handleReloadDashboard = async () => {
    if (isReloadingAll) return;

    setIsReloadingAll(true);
    setStatusScreen('loading');
    setActionBanner(null);

    try {
      const result = await reloadCompanyDashboardAction(
        data ? { companyId: data.organization.companyId } : undefined
      );

      if (result.ok) {
        setData(result.data);
        setStatusScreen('none');
        setStatusMessage(undefined);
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

      setStatusScreen('load_failed');
      setStatusMessage(result.message);
    } catch {
      setStatusScreen('load_failed');
      setStatusMessage(C.loadFailedMessage);
    } finally {
      setIsReloadingAll(false);
    }
  };

  const handleReloadDivisions = async () => {
    if (!data || isReloadingDivisions) return;

    setIsReloadingDivisions(true);
    setActionBanner(null);

    try {
      const result = await reloadCompanyDivisionsAction({
        companyId: data.organization.companyId,
      });

      if (result.ok) {
        setData((prev) =>
          prev
            ? {
                ...prev,
                divisions: result.divisions,
                fetchedAt: result.fetchedAt,
              }
            : prev
        );
        return;
      }

      if (result.code === 'UNAUTHENTICATED') {
        setStatusScreen('session_expired');
        setStatusMessage(result.message);
        return;
      }

      if (result.code === 'UNAUTHORIZED_ORG') {
        setStatusScreen('unauthorized_org');
        setStatusMessage(result.message);
        return;
      }

      setActionBanner({
        tone: 'error',
        message: result.message,
      });
    } catch {
      setActionBanner({
        tone: 'error',
        message: C.partialErrorMessage,
      });
    } finally {
      setIsReloadingDivisions(false);
    }
  };

  const renderMainContent = () => {
    if (statusScreen === 'loading') {
      return <CompanyDashboardLoadingSkeleton />;
    }

    if (statusScreen !== 'none') {
      return (
        <CompanyDashboardStatusScreen
          kind={statusScreen}
          message={statusMessage}
          fallbackPath={fallbackNav.path}
          fallbackLabel={fallbackNav.label}
          isRetrying={isReloadingAll}
          onRetry={handleReloadDashboard}
        />
      );
    }

    if (!data) {
      return (
        <CompanyDashboardStatusScreen
          kind="load_failed"
          message={C.loadFailedMessage}
          isRetrying={isReloadingAll}
          onRetry={handleReloadDashboard}
        />
      );
    }

    const effectiveBanner = actionBanner ?? resolveDefaultBanner(data);

    return (
      <div>
        <header>
          <h1 className="font-heading text-[24px] font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
            {C.pageTitle}
          </h1>
          <p className="mt-1 text-sm text-orca-ink-body">{C.pageSubtitle}</p>
        </header>

        {effectiveBanner && (
          <DashboardBanner tone={effectiveBanner.tone} message={effectiveBanner.message} />
        )}

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <CompanyProgramStatusCard
              organization={data.organization}
              isEmptyData={data.metrics.isEmpty}
              isReloading={isReloadingAll}
              onReload={handleReloadDashboard}
            />
          </div>

          <CompanyMetricsGrid
            metrics={data.metrics}
            isReloading={isReloadingAll}
            onReload={handleReloadDashboard}
          />

          {!data.metrics.isEmpty && (
            <div className="sm:col-span-2">
              <CompanyDivisionCard
                divisions={data.divisions}
                isReloading={isReloadingDivisions}
                onReload={handleReloadDivisions}
              />
            </div>
          )}
        </div>

        <p className="mt-4 flex items-start gap-2 rounded-orca-input bg-orca-status-info-bg p-3 text-xs leading-4 text-orca-status-info">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{C.privacyNoticeFooter}</span>
        </p>
      </div>
    );
  };

  return <CompanyDashboardShell user={shellUser}>{renderMainContent()}</CompanyDashboardShell>;
}
