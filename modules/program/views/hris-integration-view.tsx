'use client';

import * as React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Info,
  RefreshCw,
} from 'lucide-react';
import { CompanyDashboardShell } from '@/modules/dashboard/components/company-dashboard-shell';
import { Badge, Button } from '@/shared/components/ui';
import { cn } from '@/shared/lib/utils';
import {
  disconnectHrisIntegrationAction,
  loadHrisIntegrationsAction,
  retestHrisConnectionAction,
  runHrisSandboxSyncAction,
  saveAndTestHrisIntegrationAction,
} from '../actions/hris-integration-action';
import { HrisConnectionDetailPanel } from '../components/hris-connection-detail-panel';
import { HrisConnectionListCard } from '../components/hris-connection-list-card';
import { HrisDisconnectModal } from '../components/hris-disconnect-modal';
import {
  HrisIntegrationForm,
  type HrisIntegrationFormValues,
} from '../components/hris-integration-form';
import {
  HrisIntegrationLoadingSkeleton,
  HrisStatusScreen,
} from '../components/hris-status-screen';
import {
  HRIS_COPY as C,
  HRIS_SANDBOX_ENVIRONMENT,
} from '../constants/hris-integration';
import type {
  HrisIntegrationFieldErrors,
  HrisIntegrationFormFieldName,
  HrisIntegrationInitialState,
  HrisIntegrationItem,
  HrisIntegrationWorkspaceData,
} from '../types/hris-integration';

interface HrisIntegrationViewProps {
  initialState: HrisIntegrationInitialState;
}

type BannerTone = 'success' | 'error' | 'warning' | 'info';

interface BannerState {
  tone: BannerTone;
  message: string;
  retryKind?: 'save' | 'test' | 'sync' | 'reload';
}

const BANNER_STYLES: Record<
  BannerTone,
  { Icon: typeof Info; iconColor: string; boxClass: string }
> = {
  success: {
    Icon: CheckCircle2,
    iconColor: 'text-orca-status-success',
    boxClass: 'border-orca-status-success bg-orca-status-success-bg',
  },
  error: {
    Icon: AlertCircle,
    iconColor: 'text-orca-status-error',
    boxClass: 'border-orca-status-error bg-orca-status-error-bg',
  },
  warning: {
    Icon: AlertTriangle,
    iconColor: 'text-orca-status-warning',
    boxClass: 'border-orca-status-warning bg-orca-status-warning-bg',
  },
  info: {
    Icon: Info,
    iconColor: 'text-orca-status-info',
    boxClass: 'border-orca-status-info bg-orca-status-info-bg',
  },
};

/**
 * Orkestrator tampilan utama PB-14 (Koneksi HRIS/Payroll Mode Sandbox)
 * selaras wf14-koneksi-hris-payroll-sandbox.md & mo14-koneksi-hris-payroll-sandbox.html.
 */
export function HrisIntegrationView({ initialState }: HrisIntegrationViewProps) {
  const [screenState, setScreenState] =
    React.useState<HrisIntegrationInitialState>(initialState);
  const [viewMode, setViewMode] = React.useState<'list' | 'detail' | 'form'>('list');
  const [selectedId, setSelectedId] = React.useState<string | null>(() =>
    initialState.kind === 'ready'
      ? initialState.data.integrations[0]?.id ?? null
      : null
  );
  const [editingTarget, setEditingTarget] =
    React.useState<HrisIntegrationItem | null>(null);
  const [disconnectTarget, setDisconnectTarget] =
    React.useState<HrisIntegrationItem | null>(null);

  const [banner, setBanner] = React.useState<BannerState | null>(null);
  const [formServerErrors, setFormServerErrors] =
    React.useState<HrisIntegrationFieldErrors>({});
  const [isReloading, setIsReloading] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [busyAction, setBusyAction] = React.useState<
    'test' | 'sync' | 'disconnect' | null
  >(null);
  const [busyIntegrationId, setBusyIntegrationId] = React.useState<string | null>(
    null
  );
  const [isSessionExpired, setIsSessionExpired] = React.useState(false);

  const lastSaveValuesRef = React.useRef<HrisIntegrationFormValues | null>(null);

  const shellUser =
    screenState.kind === 'ready' ? screenState.data.user : screenState.sessionUser;

  const updateReadyData = React.useCallback(
    (
      updater: (
        prev: HrisIntegrationWorkspaceData
      ) => HrisIntegrationWorkspaceData
    ) => {
      setScreenState((prev) => {
        if (prev.kind !== 'ready') return prev;
        return { kind: 'ready', data: updater(prev.data) };
      });
    },
    []
  );

  const upsertIntegrationInState = React.useCallback(
    (updated: HrisIntegrationItem) => {
      updateReadyData((prev) => {
        const exists = prev.integrations.some((item) => item.id === updated.id);
        const nextIntegrations = exists
          ? prev.integrations.map((item) =>
              item.id === updated.id ? updated : item
            )
          : [updated, ...prev.integrations];
        return {
          ...prev,
          integrations: nextIntegrations,
        };
      });
      setSelectedId(updated.id);
    },
    [updateReadyData]
  );

  const handleReload = React.useCallback(
    async (companyId?: string) => {
      setIsReloading(true);
      setBanner(null);

      try {
        const result = await loadHrisIntegrationsAction(
          companyId ? { companyId } : undefined
        );

        if (!result.ok) {
          if (result.code === 'UNAUTHENTICATED') {
            setIsSessionExpired(true);
            return;
          }
          if (result.code === 'FORBIDDEN_NO_PERMISSION') {
            setScreenState({
              kind: 'unauthorized_role',
              sessionUser: shellUser,
              message: result.message,
              fallbackPath: result.fallbackPath,
              fallbackLabel: result.fallbackLabel,
            });
            return;
          }
          if (result.code === 'FORBIDDEN_ORG_SCOPE') {
            setScreenState({
              kind: 'cross_org_forbidden',
              sessionUser: shellUser,
              message: result.message,
            });
            return;
          }
          if (screenState.kind === 'ready') {
            setBanner({
              tone: 'error',
              message: result.message,
              retryKind: 'reload',
            });
          } else {
            setScreenState({
              kind: 'load_failed',
              sessionUser: shellUser,
              message: result.message,
            });
          }
          return;
        }

        setIsSessionExpired(false);
        setScreenState({ kind: 'ready', data: result.data });
        setSelectedId(result.data.integrations[0]?.id ?? null);
        setViewMode('list');
        setEditingTarget(null);
      } finally {
        setIsReloading(false);
      }
    },
    [screenState.kind, shellUser]
  );

  const handleSaveAndTest = React.useCallback(
    async (values: HrisIntegrationFormValues) => {
      if (screenState.kind !== 'ready') return;
      lastSaveValuesRef.current = values;
      setIsSaving(true);
      setFormServerErrors({});
      setBanner(null);

      try {
        const result = await saveAndTestHrisIntegrationAction({
          companyId: screenState.data.company.companyId,
          integrationId: values.integrationId,
          name: values.name,
          providerName: values.providerName,
          endpointUrl: values.endpointUrl,
          authMethod: values.authMethod,
          payrollCycleSchedule: values.payrollCycleSchedule,
          credential: values.credential,
          environment: HRIS_SANDBOX_ENVIRONMENT,
        });

        if (!result.ok) {
          if (result.code === 'UNAUTHENTICATED') {
            setIsSessionExpired(true);
            return;
          }
          if (result.code === 'FORBIDDEN_NO_PERMISSION') {
            setScreenState({
              kind: 'unauthorized_role',
              sessionUser: shellUser,
              message: result.message,
              fallbackPath: result.fallbackPath,
              fallbackLabel: result.fallbackLabel,
            });
            return;
          }
          if (result.code === 'FORBIDDEN_ORG_SCOPE') {
            setScreenState({
              kind: 'cross_org_forbidden',
              sessionUser: shellUser,
              message: result.message,
            });
            return;
          }
          if (result.fieldErrors) {
            setFormServerErrors(result.fieldErrors);
          }
          setBanner({
            tone: result.code === 'SANDBOX_NOT_APPROVED' ? 'warning' : 'error',
            message: result.message,
            retryKind: result.canRetry ? 'save' : undefined,
          });
          return;
        }

        upsertIntegrationInState(result.integration);
        setEditingTarget(null);
        setViewMode('detail');
        setBanner({
          tone: result.connectionSucceeded
            ? 'success'
            : result.integration.status === 'disconnected'
              ? 'warning'
              : 'error',
          message: result.message,
        });
      } finally {
        setIsSaving(false);
      }
    },
    [screenState, shellUser, upsertIntegrationInState]
  );

  const handleRetest = React.useCallback(
    async (integrationId: string) => {
      if (screenState.kind !== 'ready') return;
      setBusyAction('test');
      setBusyIntegrationId(integrationId);
      setBanner(null);

      try {
        const result = await retestHrisConnectionAction({
          companyId: screenState.data.company.companyId,
          integrationId,
        });

        if (!result.ok) {
          if (result.code === 'UNAUTHENTICATED') {
            setIsSessionExpired(true);
            return;
          }
          if (result.code === 'FORBIDDEN_NO_PERMISSION') {
            setScreenState({
              kind: 'unauthorized_role',
              sessionUser: shellUser,
              message: result.message,
              fallbackPath: result.fallbackPath,
              fallbackLabel: result.fallbackLabel,
            });
            return;
          }
          if (result.code === 'FORBIDDEN_ORG_SCOPE') {
            setScreenState({
              kind: 'cross_org_forbidden',
              sessionUser: shellUser,
              message: result.message,
            });
            return;
          }
          setBanner({
            tone: 'error',
            message: result.message,
            retryKind: result.canRetry ? 'test' : undefined,
          });
          return;
        }

        upsertIntegrationInState(result.integration);
        setViewMode('detail');
        setBanner({
          tone: result.connectionSucceeded
            ? 'success'
            : result.integration.status === 'disconnected'
              ? 'warning'
              : 'error',
          message: result.message,
        });
      } finally {
        setBusyAction(null);
        setBusyIntegrationId(null);
      }
    },
    [screenState, shellUser, upsertIntegrationInState]
  );

  const handleRunSync = React.useCallback(
    async (integrationId: string) => {
      if (screenState.kind !== 'ready') return;
      setBusyAction('sync');
      setBusyIntegrationId(integrationId);
      setBanner(null);

      try {
        const result = await runHrisSandboxSyncAction({
          companyId: screenState.data.company.companyId,
          integrationId,
        });

        if (!result.ok) {
          if (result.code === 'UNAUTHENTICATED') {
            setIsSessionExpired(true);
            return;
          }
          if (result.code === 'FORBIDDEN_NO_PERMISSION') {
            setScreenState({
              kind: 'unauthorized_role',
              sessionUser: shellUser,
              message: result.message,
              fallbackPath: result.fallbackPath,
              fallbackLabel: result.fallbackLabel,
            });
            return;
          }
          if (result.code === 'FORBIDDEN_ORG_SCOPE') {
            setScreenState({
              kind: 'cross_org_forbidden',
              sessionUser: shellUser,
              message: result.message,
            });
            return;
          }
          setBanner({
            tone: 'error',
            message: result.message,
            retryKind: result.canRetry ? 'sync' : undefined,
          });
          return;
        }

        upsertIntegrationInState(result.integration);
        setViewMode('detail');

        if (result.syncOutcome === 'succeeded') {
          setBanner({ tone: 'success', message: result.message });
        } else if (result.syncOutcome === 'rejected_non_sandbox_data') {
          setBanner({ tone: 'error', message: result.message });
        } else {
          setBanner({
            tone:
              result.integration.status === 'disconnected' ? 'warning' : 'error',
            message: result.message,
            retryKind: result.canRetry ? 'sync' : undefined,
          });
        }
      } finally {
        setBusyAction(null);
        setBusyIntegrationId(null);
      }
    },
    [screenState, shellUser, upsertIntegrationInState]
  );

  const handleConfirmDisconnect = React.useCallback(
    async (reason?: string) => {
      if (screenState.kind !== 'ready' || !disconnectTarget) return;
      const targetId = disconnectTarget.id;
      setBusyAction('disconnect');
      setBusyIntegrationId(targetId);

      try {
        const result = await disconnectHrisIntegrationAction({
          companyId: screenState.data.company.companyId,
          integrationId: targetId,
          reason,
        });

        if (!result.ok) {
          setDisconnectTarget(null);
          if (result.code === 'UNAUTHENTICATED') {
            setIsSessionExpired(true);
            return;
          }
          setBanner({ tone: 'error', message: result.message });
          return;
        }

        upsertIntegrationInState(result.integration);
        setDisconnectTarget(null);
        setViewMode('detail');
        setBanner({ tone: 'warning', message: result.message });
      } finally {
        setBusyAction(null);
        setBusyIntegrationId(null);
      }
    },
    [disconnectTarget, screenState, upsertIntegrationInState]
  );

  const handleClearServerFieldError = React.useCallback(
    (field: HrisIntegrationFormFieldName) => {
      setFormServerErrors((prev) => {
        if (!prev[field]) return prev;
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    },
    []
  );

  if (isSessionExpired) {
    return (
      <CompanyDashboardShell user={shellUser} activeNav="integrations">
        <HrisStatusScreen kind="session_expired" />
      </CompanyDashboardShell>
    );
  }

  if (screenState.kind === 'unauthorized_role') {
    return (
      <CompanyDashboardShell user={shellUser} activeNav="integrations">
        <HrisStatusScreen
          kind="unauthorized_role"
          message={screenState.message}
          fallbackPath={screenState.fallbackPath}
          fallbackLabel={screenState.fallbackLabel}
        />
      </CompanyDashboardShell>
    );
  }

  if (screenState.kind === 'cross_org_forbidden') {
    return (
      <CompanyDashboardShell user={shellUser} activeNav="integrations">
        <HrisStatusScreen
          kind="cross_org_forbidden"
          message={screenState.message}
        />
      </CompanyDashboardShell>
    );
  }

  if (screenState.kind === 'load_failed') {
    return (
      <CompanyDashboardShell user={shellUser} activeNav="integrations">
        <HrisStatusScreen
          kind="load_failed"
          message={screenState.message}
          isRetrying={isReloading}
          onRetry={() => {
            void handleReload();
          }}
        />
      </CompanyDashboardShell>
    );
  }

  if (isReloading) {
    return (
      <CompanyDashboardShell user={shellUser} activeNav="integrations">
        <HrisIntegrationLoadingSkeleton />
      </CompanyDashboardShell>
    );
  }

  const { data } = screenState;
  const isApproved = data.company.hrisSandboxApprovalStatus === 'approved';
  const selectedIntegration =
    data.integrations.find((item) => item.id === selectedId) ??
    data.integrations[0] ??
    null;

  const activeBanner: BannerState | null =
    banner ??
    (!isApproved
      ? { tone: 'warning', message: C.af03NotApproved }
      : !data.company.canManage
        ? { tone: 'info', message: C.readOnlyPermissionNotice }
        : null);

  return (
    <CompanyDashboardShell user={data.user} activeNav="integrations">
      {/* Header Halaman + Badge Mode Sandbox */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-heading text-[24px] font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
              {viewMode === 'form'
                ? editingTarget
                  ? C.editFormTitle
                  : C.createFormTitle
                : C.pageTitle}
            </h1>
            <Badge
              variant="info"
              className="gap-1.5 border-orca-secondary/40 bg-orca-status-info-bg text-orca-secondary normal-case tracking-normal"
            >
              <FlaskConical
                className="h-3.5 w-3.5 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>{C.sandboxModeBadge}</span>
            </Badge>
          </div>
          <p className="mt-1 text-sm text-orca-ink-body">
            {viewMode === 'form' ? C.formSubtitle : C.pageSubtitle}{' '}
            <span className="font-semibold text-orca-ink-heading">
              {data.company.legalName}
            </span>
          </p>
        </div>

        {/* Pemilih Organisasi (bila berwenang atas >1 perusahaan) */}
        {data.organizations.length > 1 && (
          <div className="w-full sm:w-64">
            <label
              htmlFor="hris-org-selector"
              className="block text-xs font-semibold text-orca-ink-muted"
            >
              Organisasi
            </label>
            <select
              id="hris-org-selector"
              value={data.company.companyId}
              onChange={(e) => {
                void handleReload(e.target.value);
              }}
              className="mt-1 min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-3 text-sm font-medium text-orca-ink-heading focus:border-orca-accent focus:outline-none focus:ring-2 focus:ring-orca-accent/25"
            >
              {data.organizations.map((org) => (
                <option key={org.companyId} value={org.companyId}>
                  {org.legalName}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Guardrail Permanen Mode Sandbox (wf14 & mo14) */}
      <p
        role="note"
        className="mt-4 flex items-start gap-2 rounded-orca-input border border-orca-status-info/30 bg-orca-status-info-bg p-3 text-xs font-medium leading-4 text-orca-status-info"
      >
        <FlaskConical
          className="h-4 w-4 shrink-0"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span>{C.sandboxGuardrailBanner}</span>
      </p>

      {/* Banner Status (Sukses / Peringatan AF-03 / AF-09 / Error AF-05..AF-10 / EF-01) */}
      {activeBanner && (
        <div
          role={activeBanner.tone === 'error' ? 'alert' : 'status'}
          className={cn(
            'mt-4 flex items-start gap-3 rounded-orca-btn border p-4 text-sm text-orca-ink-body',
            BANNER_STYLES[activeBanner.tone].boxClass
          )}
        >
          {React.createElement(BANNER_STYLES[activeBanner.tone].Icon, {
            className: cn(
              'h-5 w-5 shrink-0',
              BANNER_STYLES[activeBanner.tone].iconColor
            ),
            strokeWidth: 2,
            'aria-hidden': true,
          })}
          <div className="flex-1">
            <p>{activeBanner.message}</p>
            {activeBanner.retryKind && (
              <Button
                type="button"
                variant="secondary"
                leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} />}
                onClick={() => {
                  if (
                    activeBanner.retryKind === 'save' &&
                    lastSaveValuesRef.current
                  ) {
                    void handleSaveAndTest(lastSaveValuesRef.current);
                  } else if (
                    activeBanner.retryKind === 'test' &&
                    selectedIntegration
                  ) {
                    void handleRetest(selectedIntegration.id);
                  } else if (
                    activeBanner.retryKind === 'sync' &&
                    selectedIntegration
                  ) {
                    void handleRunSync(selectedIntegration.id);
                  } else {
                    void handleReload(data.company.companyId);
                  }
                }}
                className="mt-3 w-full text-sm sm:w-auto"
              >
                {C.retryButton}
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Konten Utama: Form atau Grid 2 Kolom (Daftar Koneksi + Detail & Riwayat) */}
      {viewMode === 'form' ? (
        <HrisIntegrationForm
          companyId={data.company.companyId}
          editingIntegration={editingTarget}
          isSubmitting={isSaving}
          serverFieldErrors={formServerErrors}
          onClearServerFieldError={handleClearServerFieldError}
          onCancel={() => {
            setEditingTarget(null);
            setFormServerErrors({});
            setBanner(null);
            setViewMode(selectedIntegration ? 'detail' : 'list');
          }}
          onSubmit={handleSaveAndTest}
        />
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[340px_1fr] lg:items-start">
          <div className={cn(viewMode === 'detail' && 'hidden lg:block')}>
            <HrisConnectionListCard
              integrations={data.integrations}
              selectedIntegrationId={selectedIntegration?.id ?? null}
              isApproved={isApproved}
              canManage={data.company.canManage}
              busyAction={busyAction}
              busyIntegrationId={busyIntegrationId}
              onAddIntegration={() => {
                setEditingTarget(null);
                setFormServerErrors({});
                setBanner(null);
                setViewMode('form');
              }}
              onSelectDetail={(id) => {
                setSelectedId(id);
                setBanner(null);
                setViewMode('detail');
              }}
              onRetest={(id) => {
                void handleRetest(id);
              }}
              onSync={(id) => {
                void handleRunSync(id);
              }}
            />
          </div>

          <div className={cn(viewMode !== 'detail' && 'hidden lg:block')}>
            <HrisConnectionDetailPanel
              integration={selectedIntegration}
              isApproved={isApproved}
              canManage={data.company.canManage}
              busyAction={
                busyIntegrationId === selectedIntegration?.id ? busyAction : null
              }
              onBackMobile={() => {
                setViewMode('list');
                setBanner(null);
              }}
              onEdit={(target) => {
                setEditingTarget(target);
                setFormServerErrors({});
                setBanner(null);
                setViewMode('form');
              }}
              onRetest={(id) => {
                void handleRetest(id);
              }}
              onSync={(id) => {
                void handleRunSync(id);
              }}
              onRequestDisconnect={(target) => setDisconnectTarget(target)}
            />
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Putuskan Koneksi */}
      <HrisDisconnectModal
        target={disconnectTarget}
        isSubmitting={busyAction === 'disconnect'}
        onClose={() => setDisconnectTarget(null)}
        onConfirm={handleConfirmDisconnect}
      />
    </CompanyDashboardShell>
  );
}
