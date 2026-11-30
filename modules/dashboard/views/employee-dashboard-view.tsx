'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  checkEmployeeShortcutAccessAction,
  reloadContributionSummaryAction,
  reloadEmployeeDashboardAction,
} from '../actions/employee-dashboard-action';
import { ContributionSummaryCard } from '../components/contribution-summary-card';
import {
  DashboardBanner,
  type DashboardBannerTone,
} from '../components/dashboard-banner';
import { DashboardShortcuts } from '../components/dashboard-shortcuts';
import {
  DashboardLoadingSkeleton,
  DashboardStatusScreen,
  type DashboardStatusScreenKind,
} from '../components/dashboard-status-screen';
import { EmployeeDashboardShell } from '../components/employee-dashboard-shell';
import { MembershipStatusCard } from '../components/membership-status-card';
import { OrcaSonarDashboardCard } from '../components/orca-sonar-dashboard-card';
import {
  EMPLOYEE_DASHBOARD_COPY as C,
  extractFirstName,
  formatWibDateTime,
} from '../constants/employee-dashboard';
import type {
  DashboardShortcutItem,
  DashboardShortcutKey,
  EmployeeDashboardData,
  EmployeeDashboardInitialState,
} from '../types/employee-dashboard';

interface EmployeeDashboardViewProps {
  initialState: EmployeeDashboardInitialState;
}

interface BannerState {
  tone: DashboardBannerTone;
  message: string;
}

function getStaleBanner(data: EmployeeDashboardData): BannerState | null {
  if (
    data.membership.isLinkedActive &&
    data.contribution.status === 'stale' &&
    data.contribution.updatedAt
  ) {
    return {
      tone: 'info',
      message: `${C.af03BannerPrefix} ${formatWibDateTime(data.contribution.updatedAt)}.`,
    };
  }
  return null;
}

/**
 * Tampilan utama Dashboard Karyawan (PB-10).
 * Mengelola seluruh skenario AC-1..AC-4, AF-01..AF-04, dan EF-01..EF-04
 * sesuai wf10-dashboard-karyawan.md & mo10-dashboard-karyawan.html.
 */
export function EmployeeDashboardView({ initialState }: EmployeeDashboardViewProps) {
  const router = useRouter();
  const firstShortcutRef = React.useRef<HTMLButtonElement>(null);

  const [data, setData] = React.useState<EmployeeDashboardData | null>(
    initialState.kind === 'ready' ? initialState.data : null
  );
  const [statusScreen, setStatusScreen] = React.useState<'none' | 'loading' | DashboardStatusScreenKind>(
    () => {
      if (initialState.kind === 'ready') return 'none';
      return initialState.kind;
    }
  );
  const [statusMessage, setStatusMessage] = React.useState<string | undefined>(() => {
    if (initialState.kind === 'ready') return undefined;
    return initialState.message;
  });
  const [roleRedirect, setRoleRedirect] = React.useState<{
    path: string;
    label: string;
  } | null>(() =>
    initialState.kind === 'role_mismatch'
      ? { path: initialState.redirectPath, label: initialState.targetLabel }
      : null
  );

  const [actionBanner, setActionBanner] = React.useState<BannerState | null>(null);
  const [activeShortcutKey, setActiveShortcutKey] = React.useState<DashboardShortcutKey | null>(
    null
  );
  const [pendingShortcutKey, setPendingShortcutKey] = React.useState<DashboardShortcutKey | null>(
    null
  );
  const [isReloadingContribution, setIsReloadingContribution] = React.useState(false);
  const [isRetryingDashboard, setIsRetryingDashboard] = React.useState(false);

  const shellUser =
    data?.user ??
    (initialState.kind === 'ready' ? initialState.data.user : initialState.sessionUser);

  const handleRetryDashboard = async () => {
    setIsRetryingDashboard(true);
    setStatusScreen('loading');
    setActionBanner(null);

    try {
      const result = await reloadEmployeeDashboardAction();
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

      if (result.code === 'ROLE_MISMATCH') {
        setRoleRedirect({ path: result.redirectPath, label: result.targetLabel });
        setStatusScreen('role_mismatch');
        setStatusMessage(result.message);
        return;
      }

      if (result.code === 'FORBIDDEN') {
        setStatusScreen('forbidden');
        setStatusMessage(result.message);
        return;
      }

      setStatusScreen('load_failed');
      setStatusMessage(result.message);
    } catch {
      setStatusScreen('load_failed');
      setStatusMessage(C.ef04Message);
    } finally {
      setIsRetryingDashboard(false);
    }
  };

  const handleReloadContribution = async () => {
    if (!data || isReloadingContribution) return;

    setIsReloadingContribution(true);
    setActionBanner(null);

    try {
      const result = await reloadContributionSummaryAction();
      if (result.ok) {
        setData((prev) =>
          prev
            ? {
                ...prev,
                contribution: result.contribution,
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

      if (result.code === 'ROLE_MISMATCH') {
        setStatusScreen('role_mismatch');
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
      setIsReloadingContribution(false);
    }
  };

  const handleExploreFirstSteps = () => {
    setActiveShortcutKey('profil');
    setActionBanner({
      tone: 'info',
      message: C.emptyGuidanceBanner,
    });
    firstShortcutRef.current?.focus();
  };

  const handleSelectShortcut = async (shortcut: DashboardShortcutItem) => {
    setActiveShortcutKey(shortcut.key);
    setPendingShortcutKey(shortcut.key);
    setActionBanner(null);

    try {
      const result = await checkEmployeeShortcutAccessAction({
        shortcutKey: shortcut.key,
      });

      if (!result.ok) {
        if (result.code === 'UNAUTHENTICATED') {
          setStatusScreen('session_expired');
          setStatusMessage(result.message);
          return;
        }
        if (result.code === 'ROLE_MISMATCH') {
          setStatusScreen('role_mismatch');
          setStatusMessage(result.message);
          return;
        }
        setActionBanner({
          tone: 'error',
          message: result.message,
        });
        return;
      }

      if (!result.allowed) {
        setActionBanner({
          tone: 'error',
          message: result.message,
        });
        return;
      }

      router.push(result.href);
    } catch {
      setActionBanner({
        tone: 'error',
        message: C.shortcutDeniedMessage,
      });
    } finally {
      setPendingShortcutKey(null);
    }
  };

  const renderMainContent = () => {
    if (statusScreen === 'loading') {
      return <DashboardLoadingSkeleton firstName={extractFirstName(shellUser.fullName)} />;
    }

    if (statusScreen !== 'none') {
      return (
        <DashboardStatusScreen
          kind={statusScreen}
          message={statusMessage}
          redirectPath={roleRedirect?.path}
          targetLabel={roleRedirect?.label}
          isRetrying={isRetryingDashboard}
          onRetry={handleRetryDashboard}
        />
      );
    }

    if (!data) {
      return (
        <DashboardStatusScreen
          kind="load_failed"
          message={C.ef04Message}
          isRetrying={isRetryingDashboard}
          onRetry={handleRetryDashboard}
        />
      );
    }

    const effectiveBanner = actionBanner ?? getStaleBanner(data);
    const showContributionCard = data.membership.isLinkedActive;

    return (
      <div>
        <header>
          <h1 className="font-heading text-[24px] font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
            {C.pageTitle}
          </h1>
          <p className="mt-1 text-sm text-orca-ink-body">
            {C.greetingPrefix} {data.firstName}. {C.greetingSuffix}
          </p>
        </header>

        {effectiveBanner && (
          <DashboardBanner tone={effectiveBanner.tone} message={effectiveBanner.message} />
        )}

        <div
          className={
            showContributionCard ? 'mt-6 grid gap-4 lg:grid-cols-2' : 'mt-6 grid gap-4'
          }
        >
          <MembershipStatusCard membership={data.membership} />

          {showContributionCard && (
            <ContributionSummaryCard
              contribution={data.contribution}
              isReloading={isReloadingContribution}
              onReload={handleReloadContribution}
              onExploreFirstSteps={handleExploreFirstSteps}
            />
          )}
        </div>

        <OrcaSonarDashboardCard initialSummary={data.sonarSummary} />

        <DashboardShortcuts
          shortcuts={data.shortcuts}
          activeKey={activeShortcutKey}
          pendingKey={pendingShortcutKey}
          firstShortcutRef={firstShortcutRef}
          onSelectShortcut={handleSelectShortcut}
        />
      </div>
    );
  };

  return <EmployeeDashboardShell user={shellUser}>{renderMainContent()}</EmployeeDashboardShell>;
}
