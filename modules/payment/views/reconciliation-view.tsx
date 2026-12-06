'use client';

import * as React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  FlaskConical,
  Info,
  Play,
  RefreshCw,
  Scale,
  Search,
} from 'lucide-react';
import { CompanyDashboardShell } from '@/modules/dashboard/components/company-dashboard-shell';
import { InvestmentShell } from '@/modules/investment/components/investment-shell';
import { Badge, Button, Card } from '@/shared/components/ui';
import { formatRupiah } from '@/shared/lib/format';
import {
  loadReconciliationWorkspaceAction,
  refreshRefundRequestStatusAction,
  resolveReconciliationAction,
  runReconciliationBatchAction,
  simulateFailedTransactionAction,
  submitUserRefundRequestAction,
} from '../actions/reconciliation-action';
import { ReconciliationDetailPanel } from '../components/reconciliation-detail-panel';
import {
  ReconciliationResolutionModal,
  UserRefundRequestModal,
} from '../components/reconciliation-resolution-modal';
import {
  ReconciliationEmptyState,
  ReconciliationStatusScreen,
  ReconciliationWorkspaceSkeleton,
} from '../components/reconciliation-status-screen';
import {
  BATCH_SIMULATION_OPTIONS,
  FAILURE_SIMULATION_OPTIONS,
  INCIDENT_STATUS_META,
  RECONCILIATION_COPY as C,
  RECONCILIATION_FILTER_OPTIONS,
  RECONCILIATION_MATCH_META,
  RECONCILIATION_SOURCE_LABELS,
  REFUND_STATUS_META,
} from '../constants/reconciliation';
import type {
  FailedTransactionIncidentItem,
  FailureSimulationScenario,
  ReconciliationBatchScenario,
  ReconciliationFilterKey,
  ReconciliationInitialState,
  ReconciliationResolutionActionType,
  ReconciliationSourceType,
  RefundProviderSimulationOutcome,
} from '../types/reconciliation';

interface ReconciliationViewProps {
  initialState: ReconciliationInitialState;
}

type BannerTone = 'success' | 'error' | 'warning' | 'info';

interface BannerState {
  tone: BannerTone;
  message: string;
}

function matchesReconciliationFilter(
  incident: FailedTransactionIncidentItem,
  filter: ReconciliationFilterKey
): boolean {
  if (filter === 'ALL') return true;
  const rec = incident.latestReconciliationItem;

  if (filter === 'RESOLVED') {
    return incident.status === 'RESOLVED' || incident.status === 'CLOSED';
  }
  if (filter === 'MATCHED') {
    return rec?.matchStatus === 'MATCHED';
  }
  if (filter === 'INCOMPLETE') {
    return Boolean(
      rec?.matchStatus === 'UNMATCHED_EXTERNAL' ||
        rec?.matchStatus === 'UNMATCHED_INTERNAL' ||
        incident.failureCategory === 'TIMEOUT_UNCONFIRMED'
    );
  }
  if (filter === 'NEEDS_REVIEW') {
    return (
      incident.status === 'OPEN' ||
      incident.status === 'IN_REVIEW' ||
      incident.status === 'WAITING_PARTNER' ||
      rec?.reviewStatus === 'NEEDS_REVIEW' ||
      rec?.reviewStatus === 'IN_REVIEW'
    );
  }
  return true;
}

export function ReconciliationView({ initialState }: ReconciliationViewProps) {
  const [screenState, setScreenState] =
    React.useState<ReconciliationInitialState>(initialState);
  const [statusFilter, setStatusFilter] =
    React.useState<ReconciliationFilterKey>('ALL');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedIncidentId, setSelectedIncidentId] = React.useState<string | null>(() => {
    if (initialState.kind !== 'ready') return null;
    return (
      initialState.data.focusedIncidentId ??
      initialState.data.incidents[0]?.id ??
      null
    );
  });

  // Kontrol simulasi & batch rekonsiliasi
  const [failureScenario, setFailureScenario] =
    React.useState<FailureSimulationScenario>('payroll_received_order_failed');
  const [batchSourceType, setBatchSourceType] =
    React.useState<ReconciliationSourceType>('PAYROLL_SETTLEMENT');
  const [batchScenario, setBatchScenario] =
    React.useState<ReconciliationBatchScenario>('mixed_discrepancy');

  // State modal & loading
  const [resolveModalIncident, setResolveModalIncident] =
    React.useState<FailedTransactionIncidentItem | null>(null);
  const [refundModalIncident, setRefundModalIncident] =
    React.useState<FailedTransactionIncidentItem | null>(null);
  const [banner, setBanner] = React.useState<BannerState | null>(null);
  const [isReloading, setIsReloading] = React.useState(false);
  const [isSimulatingFailure, setIsSimulatingFailure] = React.useState(false);
  const [isRunningBatch, setIsRunningBatch] = React.useState(false);
  const [isSubmittingResolution, setIsSubmittingResolution] = React.useState(false);
  const [isSubmittingRefund, setIsSubmittingRefund] = React.useState(false);
  const [isRefreshingRefund, setIsRefreshingRefund] = React.useState(false);
  const [isSessionExpired, setIsSessionExpired] = React.useState(false);

  const shellUser =
    screenState.kind === 'ready'
      ? screenState.data.user
      : screenState.sessionUser;

  const isOperatorShell =
    screenState.kind === 'ready'
      ? screenState.data.accessMode === 'operator'
      : shellUser.accountType === 'company_admin';

  const reloadWorkspace = React.useCallback(
    async (opts?: {
      companyId?: string;
      keepBanner?: boolean;
      selectIncidentId?: string;
    }) => {
      setIsReloading(true);
      if (!opts?.keepBanner) setBanner(null);

      try {
        const res = await loadReconciliationWorkspaceAction({
          companyId: opts?.companyId,
        });

        if (!res.ok) {
          if (res.code === 'UNAUTHENTICATED') {
            setIsSessionExpired(true);
            return;
          }
          if (
            res.code === 'FORBIDDEN_ACCESS' ||
            res.code === 'FORBIDDEN_ORG_SCOPE' ||
            res.code === 'INCIDENT_NOT_FOUND'
          ) {
            setScreenState({
              kind: 'forbidden',
              sessionUser: shellUser,
              title: 'Akses Dibatasi',
              message: res.message,
              fallbackPath: res.fallbackPath,
              fallbackLabel: res.fallbackLabel,
            });
            return;
          }
          setBanner({ tone: 'error', message: res.message });
          return;
        }

        setIsSessionExpired(false);
        setScreenState({ kind: 'ready', data: res.data });
        setSelectedIncidentId((prev) => {
          if (opts?.selectIncidentId) return opts.selectIncidentId;
          if (prev && res.data.incidents.some((i) => i.id === prev)) return prev;
          return res.data.incidents[0]?.id ?? null;
        });
      } finally {
        setIsReloading(false);
      }
    },
    [shellUser]
  );

  const handleSimulateFailure = React.useCallback(async () => {
    if (screenState.kind !== 'ready') return;
    setIsSimulatingFailure(true);
    setBanner(null);

    try {
      const scenarioToRun: FailureSimulationScenario =
        screenState.data.accessMode === 'user'
          ? 'payment_purchase_failed'
          : failureScenario;

      const res = await simulateFailedTransactionAction({
        companyId: screenState.data.company?.companyId,
        scenario: scenarioToRun,
      });

      if (!res.ok) {
        if (res.code === 'UNAUTHENTICATED') {
          setIsSessionExpired(true);
          return;
        }
        setBanner({ tone: 'error', message: res.message });
        return;
      }

      setBanner({ tone: 'info', message: res.message });
      await reloadWorkspace({
        companyId: screenState.data.company?.companyId,
        keepBanner: true,
        selectIncidentId: res.incidentId,
      });
    } finally {
      setIsSimulatingFailure(false);
    }
  }, [screenState, failureScenario, reloadWorkspace]);

  const handleRunBatch = React.useCallback(
    async (overrideScenario?: ReconciliationBatchScenario) => {
      if (screenState.kind !== 'ready' || screenState.data.accessMode !== 'operator') {
        return;
      }
      setIsRunningBatch(true);
      setBanner(null);

      try {
        const res = await runReconciliationBatchAction({
          companyId: screenState.data.company?.companyId,
          sourceType: batchSourceType,
          scenario: overrideScenario ?? batchScenario,
        });

        if (!res.ok) {
          if (res.code === 'UNAUTHENTICATED') {
            setIsSessionExpired(true);
            return;
          }
          setBanner({
            tone: res.code === 'PROVIDER_UNAVAILABLE' ? 'warning' : 'error',
            message: res.message,
          });
          await reloadWorkspace({
            companyId: screenState.data.company?.companyId,
            keepBanner: true,
          });
          return;
        }

        setBanner({
          tone: res.needsReviewCount > 0 ? 'warning' : 'success',
          message: res.message,
        });
        await reloadWorkspace({
          companyId: screenState.data.company?.companyId,
          keepBanner: true,
        });
      } finally {
        setIsRunningBatch(false);
      }
    },
    [screenState, batchSourceType, batchScenario, reloadWorkspace]
  );

  const handleSubmitResolution = React.useCallback(
    async (payload: {
      incidentId: string;
      reconciliationItemId?: string;
      actionType: ReconciliationResolutionActionType;
      resolutionNotes: string;
      sourceOfTruthConfirmed: boolean;
      manualFinalOutcome?:
        | 'CONFIRM_MATCHED_RESOLVED'
        | 'KEEP_FAILED_CLOSED'
        | 'ESCALATE_WAITING_PARTNER';
    }) => {
      if (screenState.kind !== 'ready') return;
      setIsSubmittingResolution(true);
      setBanner(null);

      try {
        const res = await resolveReconciliationAction({
          ...payload,
          companyId: screenState.data.company?.companyId,
        });

        if (!res.ok) {
          if (res.code === 'UNAUTHENTICATED') {
            setIsSessionExpired(true);
            return;
          }
          setBanner({ tone: 'error', message: res.message });
          return;
        }

        setResolveModalIncident(null);
        setBanner({ tone: 'success', message: res.message });
        await reloadWorkspace({
          companyId: screenState.data.company?.companyId,
          keepBanner: true,
          selectIncidentId: res.incidentId,
        });
      } finally {
        setIsSubmittingResolution(false);
      }
    },
    [screenState, reloadWorkspace]
  );

  const handleSubmitUserRefund = React.useCallback(
    async (payload: { incidentId: string; reasonDetail?: string }) => {
      if (screenState.kind !== 'ready') return;
      setIsSubmittingRefund(true);
      setBanner(null);

      try {
        const res = await submitUserRefundRequestAction(payload);
        if (!res.ok) {
          if (res.code === 'UNAUTHENTICATED') {
            setIsSessionExpired(true);
            return;
          }
          setBanner({
            tone: res.code === 'NOT_ELIGIBLE' ? 'warning' : 'error',
            message: res.message,
          });
          setRefundModalIncident(null);
          return;
        }

        setRefundModalIncident(null);
        setBanner({ tone: 'success', message: res.message });
        await reloadWorkspace({
          companyId: screenState.data.company?.companyId,
          keepBanner: true,
          selectIncidentId: payload.incidentId,
        });
      } finally {
        setIsSubmittingRefund(false);
      }
    },
    [screenState, reloadWorkspace]
  );

  const handleRefreshRefundStatus = React.useCallback(
    async (
      refundRequestId: string,
      simulateOutcome?: RefundProviderSimulationOutcome
    ) => {
      if (screenState.kind !== 'ready') return;
      setIsRefreshingRefund(true);
      setBanner(null);

      try {
        const res = await refreshRefundRequestStatusAction({
          refundRequestId,
          simulateOutcome,
        });

        if (!res.ok) {
          if (res.code === 'UNAUTHENTICATED') {
            setIsSessionExpired(true);
            return;
          }
          setBanner({ tone: 'error', message: res.message });
          return;
        }

        setBanner({
          tone:
            res.requestStatus === 'COMPLETED'
              ? 'success'
              : res.requestStatus === 'REJECTED'
                ? 'error'
                : 'info',
          message: res.message,
        });
        await reloadWorkspace({
          companyId: screenState.data.company?.companyId,
          keepBanner: true,
        });
      } finally {
        setIsRefreshingRefund(false);
      }
    },
    [screenState, reloadWorkspace]
  );

  const wrapWithShell = (content: React.ReactNode) =>
    isOperatorShell ? (
      <CompanyDashboardShell user={shellUser} activeNav="reconciliation">
        {content}
      </CompanyDashboardShell>
    ) : (
      <InvestmentShell user={shellUser} activeNav="penanganan-transaksi">
        {content}
      </InvestmentShell>
    );

  if (isSessionExpired) {
    return wrapWithShell(
      <ReconciliationStatusScreen kind="session_expired" message={C.sessionExpired} />
    );
  }

  if (screenState.kind === 'forbidden') {
    return wrapWithShell(
      <ReconciliationStatusScreen
        kind="forbidden"
        title={screenState.title}
        message={screenState.message}
        fallbackPath={screenState.fallbackPath}
        fallbackLabel={screenState.fallbackLabel}
      />
    );
  }

  if (screenState.kind === 'load_failed') {
    return wrapWithShell(
      <ReconciliationStatusScreen
        kind="load_failed"
        message={screenState.message}
        onRetry={() => reloadWorkspace()}
      />
    );
  }

  const data = screenState.data;
  const isOperator = data.accessMode === 'operator';
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredIncidents = data.incidents.filter((item) => {
    if (!matchesReconciliationFilter(item, statusFilter)) return false;
    if (!normalizedQuery) return true;
    const haystack = [
      item.ticketCode,
      item.internalReference ?? '',
      item.externalReference ?? '',
      item.sourceTransactionLabel,
      item.failureCategoryLabel,
      item.userFullName ?? '',
      item.providerOrPartnerName ?? '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const activeIncident =
    filteredIncidents.find((i) => i.id === selectedIncidentId) ??
    data.incidents.find((i) => i.id === selectedIncidentId) ??
    filteredIncidents[0] ??
    null;

  const bannerIcon =
    banner?.tone === 'success' ? (
      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-success" strokeWidth={2} />
    ) : banner?.tone === 'warning' ? (
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-warning" strokeWidth={2} />
    ) : banner?.tone === 'error' ? (
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error" strokeWidth={2} />
    ) : (
      <Info className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info" strokeWidth={2} />
    );

  const bannerStyle =
    banner?.tone === 'success'
      ? 'border-orca-status-success/40 bg-orca-status-success-bg text-orca-ink-heading'
      : banner?.tone === 'warning'
        ? 'border-orca-status-warning/40 bg-orca-status-warning-bg text-orca-ink-heading'
        : banner?.tone === 'error'
          ? 'border-orca-status-error/40 bg-orca-status-error-bg text-orca-ink-heading'
          : 'border-orca-status-info/40 bg-orca-status-info-bg text-orca-ink-heading';

  return wrapWithShell(
    <div className="space-y-6">
      {/* Header Halaman */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          {isOperator && (
            <p className="text-xs font-semibold uppercase tracking-wide text-orca-secondary">
              {C.operatorBreadcrumb}
              {data.company ? ` · ${data.company.legalName}` : ''}
            </p>
          )}
          <h1 className="mt-1 font-heading text-2xl font-bold text-orca-ink-heading">
            {isOperator ? C.operatorPageTitle : C.userPageTitle}
          </h1>
          <p className="mt-1 text-sm text-orca-ink-body">
            {isOperator ? C.operatorPageSubtitle : C.userPageSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isOperator && data.organizations.length > 1 && (
            <select
              aria-label="Pilih perusahaan"
              value={data.company?.companyId ?? ''}
              onChange={(e) => reloadWorkspace({ companyId: e.target.value })}
              className="min-h-[48px] rounded-orca-input border-[1.5px] border-orca-border bg-white px-3 text-sm font-medium text-orca-ink-heading focus:border-orca-accent focus:outline-none focus:ring-4 focus:ring-orca-accent/25"
            >
              {data.organizations.map((org) => (
                <option key={org.companyId} value={org.companyId}>
                  {org.legalName}
                </option>
              ))}
            </select>
          )}
          <Button
            variant="secondary"
            onClick={() => reloadWorkspace({ companyId: data.company?.companyId })}
            isLoading={isReloading}
            loadingText="Memuat..."
          >
            <RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>Muat Ulang</span>
          </Button>
        </div>
      </div>

      {/* Banner Wajib Mode Simulasi (wf35) */}
      <div
        role="status"
        className="flex items-start gap-3 rounded-orca-card border border-orca-status-info/40 bg-orca-status-info-bg px-4 py-3.5 text-sm text-orca-ink-heading"
      >
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info" strokeWidth={2} />
        <p>{C.simulationBanner}</p>
      </div>

      {/* Feedback Banner */}
      {banner && (
        <div
          role="alert"
          className={`flex items-start gap-3 rounded-orca-card border px-4 py-3.5 text-sm ${bannerStyle}`}
        >
          {bannerIcon}
          <p className="flex-1">{banner.message}</p>
        </div>
      )}

      {/* Ringkasan KPI */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-semibold text-orca-ink-muted">Transaksi Bermasalah</p>
          <p className="mt-1 font-heading text-2xl font-bold text-orca-ink-heading tabular-nums">
            {data.metrics.totalIncidents}
          </p>
          <p className="mt-1 text-xs text-orca-ink-muted tabular-nums">
            {data.metrics.openIncidentsCount} aktif / menunggu mitra
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-orca-ink-muted">Perlu Pemeriksaan</p>
          <p className="mt-1 font-heading text-2xl font-bold text-orca-status-warning tabular-nums">
            {data.metrics.inReviewCount + data.metrics.needsReviewCount}
          </p>
          <p className="mt-1 text-xs text-orca-ink-muted">
            Tidak diubah otomatis menjadi berhasil
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-orca-ink-muted">Permintaan Refund Aktif</p>
          <p className="mt-1 font-heading text-2xl font-bold text-orca-secondary tabular-nums">
            {data.metrics.activeRefundsCount}
          </p>
          <p className="mt-1 text-xs text-orca-ink-muted">
            Terpisah dari status investasi
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-orca-ink-muted">Terselesaikan</p>
          <p className="mt-1 font-heading text-2xl font-bold text-orca-status-success tabular-nums">
            {data.metrics.resolvedCount}
          </p>
          <p className="mt-1 text-xs text-orca-ink-muted">
            Tercatat di riwayat &amp; Audit Log PB-25
          </p>
        </Card>
      </div>

      {/* Bagian Khusus Operator: Batch Rekonsiliasi & Simulasi Tangkap Transaksi Gagal */}
      {isOperator && (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Kartu Batch Rekonsiliasi (wf35 Desktop) */}
          <Card className="p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-heading text-base font-bold text-orca-ink-heading">
                  <Scale className="h-5 w-5 text-orca-secondary" strokeWidth={2} />
                  <span>Batch Rekonsiliasi Terakhir</span>
                </h2>
                {data.latestBatch ? (
                  <p className="mt-1 text-xs text-orca-ink-muted tabular-nums">
                    Batch {data.latestBatch.batchCode} · {data.latestBatch.startedAtLabel} ·{' '}
                    {data.latestBatch.providerName}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-orca-ink-muted">
                    Belum ada batch rekonsiliasi yang dijalankan pada perusahaan ini.
                  </p>
                )}
              </div>
              {data.latestBatch && (
                <Badge
                  variant={
                    data.latestBatch.status === 'COMPLETED'
                      ? 'success'
                      : data.latestBatch.status === 'INCOMPLETE' ||
                          data.latestBatch.status === 'FAILED'
                        ? 'error'
                        : 'info'
                  }
                  size="sm"
                >
                  {data.latestBatch.status === 'COMPLETED'
                    ? 'Selesai'
                    : data.latestBatch.status === 'INCOMPLETE'
                      ? 'Tidak Lengkap'
                      : data.latestBatch.status}
                </Badge>
              )}
            </div>

            {data.latestBatch && (
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-orca-input bg-orca-surface-canvas p-3 text-center text-xs">
                <div>
                  <span className="block text-orca-ink-muted">Cocok</span>
                  <b className="mt-0.5 block text-base text-orca-status-success tabular-nums">
                    {data.latestBatch.matchedCount}
                  </b>
                </div>
                <div>
                  <span className="block text-orca-ink-muted">Perlu Pemeriksaan</span>
                  <b className="mt-0.5 block text-base text-orca-status-warning tabular-nums">
                    {data.latestBatch.needsReviewCount}
                  </b>
                </div>
                <div>
                  <span className="block text-orca-ink-muted">Tidak Lengkap</span>
                  <b className="mt-0.5 block text-base text-orca-status-error tabular-nums">
                    {data.latestBatch.unmatchedCount}
                  </b>
                </div>
              </div>
            )}

            {data.latestBatch?.status === 'INCOMPLETE' && (
              <div
                role="alert"
                className="mt-3 flex flex-col gap-2 rounded-lg border border-orca-status-error/40 bg-orca-status-error-bg p-3 text-xs text-orca-ink-heading sm:flex-row sm:items-center sm:justify-between"
              >
                <span>{data.latestBatch.safeErrorSummary ?? C.providerTimeoutBanner}</span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleRunBatch('mixed_discrepancy')}
                  isLoading={isRunningBatch}
                  loadingText="Menjalankan..."
                >
                  Jalankan Ulang
                </Button>
              </div>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="recon-source-select"
                  className="block text-xs font-semibold text-orca-ink-heading"
                >
                  Sumber Pembanding
                </label>
                <select
                  id="recon-source-select"
                  value={batchSourceType}
                  onChange={(e) =>
                    setBatchSourceType(e.target.value as ReconciliationSourceType)
                  }
                  disabled={isRunningBatch}
                  className="mt-1 min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-3 text-sm text-orca-ink-heading focus:border-orca-accent focus:outline-none focus:ring-4 focus:ring-orca-accent/25"
                >
                  {Object.entries(RECONCILIATION_SOURCE_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="recon-scenario-select"
                  className="block text-xs font-semibold text-orca-ink-heading"
                >
                  Skenario Simulasi
                </label>
                <select
                  id="recon-scenario-select"
                  value={batchScenario}
                  onChange={(e) =>
                    setBatchScenario(e.target.value as ReconciliationBatchScenario)
                  }
                  disabled={isRunningBatch}
                  className="mt-1 min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-3 text-sm text-orca-ink-heading focus:border-orca-accent focus:outline-none focus:ring-4 focus:ring-orca-accent/25"
                >
                  {BATCH_SIMULATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4">
              <Button
                variant="primary"
                onClick={() => handleRunBatch()}
                isLoading={isRunningBatch}
                loadingText={C.runningReconciliation}
                className="w-full"
              >
                <Play className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span>Jalankan Rekonsiliasi</span>
              </Button>
            </div>
          </Card>

          {/* Kartu Simulator Tangkap Kegagalan Transaksi */}
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-heading text-base font-bold text-orca-ink-heading">
              <FlaskConical className="h-5 w-5 text-orca-secondary" strokeWidth={2} />
              <span>Simulasi Tangkap Transaksi Gagal / Selisih</span>
            </h2>
            <p className="mt-1 text-xs text-orca-ink-muted">
              Simulasikan insiden transaksi bermasalah pada mode sandbox untuk menguji penangkapan data, audit PB-25, pemberitahuan PB-24, dan penyelesaian rekonsiliasi.
            </p>

            <div className="mt-4">
              <label
                htmlFor="failure-scenario-select"
                className="block text-xs font-semibold text-orca-ink-heading"
              >
                Pilih Skenario Kegagalan
              </label>
              <select
                id="failure-scenario-select"
                value={failureScenario}
                onChange={(e) =>
                  setFailureScenario(e.target.value as FailureSimulationScenario)
                }
                disabled={isSimulatingFailure}
                className="mt-1 min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-3 text-sm text-orca-ink-heading focus:border-orca-accent focus:outline-none focus:ring-4 focus:ring-orca-accent/25"
              >
                {FAILURE_SIMULATION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-xs text-orca-ink-body">
                {
                  FAILURE_SIMULATION_OPTIONS.find((o) => o.value === failureScenario)
                    ?.description
                }
              </p>
            </div>

            <div className="mt-4">
              <Button
                variant="secondary"
                onClick={handleSimulateFailure}
                isLoading={isSimulatingFailure}
                loadingText="Menangkap Insiden..."
                className="w-full"
              >
                <AlertTriangle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span>Simulasikan &amp; Tangkap Transaksi Gagal</span>
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Filter Status Rekonsiliasi & Pencarian */}
      {data.incidents.length > 0 && (
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="Filter status rekonsiliasi"
              className="flex flex-wrap gap-2"
            >
              {RECONCILIATION_FILTER_OPTIONS.map((opt) => {
                const active = statusFilter === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(opt.key)}
                    className={`min-h-[48px] rounded-orca-btn border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                      active
                        ? 'border-orca-primary bg-orca-primary text-white'
                        : 'border-orca-border-subtle bg-white text-orca-ink-body hover:bg-orca-surface-muted'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-orca-ink-muted"
                strokeWidth={2}
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari tiket atau referensi..."
                aria-label="Cari tiket atau referensi transaksi"
                className="min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white pl-10 pr-3 text-sm text-orca-ink-heading placeholder:text-orca-ink-muted focus:border-orca-accent focus:outline-none focus:ring-4 focus:ring-orca-accent/25"
              />
            </div>
          </div>

          {/* Daftar Transaksi Bermasalah */}
          {isReloading ? (
            <div className="mt-4">
              <ReconciliationWorkspaceSkeleton />
            </div>
          ) : filteredIncidents.length === 0 ? (
            <div className="mt-6 rounded-orca-input border border-dashed border-orca-border p-6 text-center text-sm text-orca-ink-muted">
              Tidak ada transaksi yang cocok dengan filter status atau kata kunci Anda.
            </div>
          ) : (
            <>
              {/* Tabel Desktop */}
              <div className="mt-4 hidden overflow-x-auto md:block">
                <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-orca-border-subtle text-xs uppercase tracking-wide text-orca-ink-muted">
                      <th className="py-3 pr-3 font-semibold">Tiket / Referensi</th>
                      <th className="py-3 pr-3 font-semibold">Jenis Transaksi</th>
                      <th className="py-3 pr-3 font-semibold">Nom. Orca</th>
                      <th className="py-3 pr-3 font-semibold">Nom. Mitra</th>
                      <th className="py-3 pr-3 font-semibold">Hasil / Status</th>
                      <th className="py-3 pr-3 font-semibold">Refund</th>
                      <th className="py-3 text-right font-semibold">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-orca-border-subtle">
                    {filteredIncidents.map((item) => {
                      const isSelected = activeIncident?.id === item.id;
                      const statusMeta = INCIDENT_STATUS_META[item.status];
                      const matchMeta = item.latestReconciliationItem
                        ? RECONCILIATION_MATCH_META[
                            item.latestReconciliationItem.matchStatus
                          ]
                        : null;
                      const refundMeta = item.latestRefundRequest
                        ? REFUND_STATUS_META[item.latestRefundRequest.requestStatus]
                        : null;

                      return (
                        <tr
                          key={item.id}
                          onClick={() => setSelectedIncidentId(item.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-orca-status-info-bg/50'
                              : 'hover:bg-orca-surface-canvas'
                          }`}
                        >
                          <td className="py-3.5 pr-3">
                            <p className="font-semibold text-orca-ink-heading tabular-nums">
                              {item.internalReference ?? item.externalReference ?? item.ticketCode}
                            </p>
                            <p className="text-xs text-orca-ink-muted tabular-nums">
                              {item.ticketCode} · {item.occurredAtLabel}
                            </p>
                          </td>
                          <td className="py-3.5 pr-3">
                            <p className="font-medium text-orca-ink-heading">
                              {item.sourceTransactionLabel}
                            </p>
                            <p className="text-xs text-orca-ink-muted">
                              {item.failureCategoryLabel}
                            </p>
                          </td>
                          <td className="py-3.5 pr-3 font-semibold text-orca-ink-heading tabular-nums">
                            {item.latestReconciliationItem?.internalAmountIdr != null
                              ? formatRupiah(item.latestReconciliationItem.internalAmountIdr)
                              : item.amountIdr != null
                                ? formatRupiah(item.amountIdr)
                                : 'Tidak tersedia'}
                          </td>
                          <td className="py-3.5 pr-3 font-semibold text-orca-ink-body tabular-nums">
                            {item.latestReconciliationItem?.externalAmountIdr != null
                              ? formatRupiah(item.latestReconciliationItem.externalAmountIdr)
                              : 'Tidak tersedia'}
                          </td>
                          <td className="py-3.5 pr-3">
                            <div className="flex flex-col items-start gap-1">
                              <Badge variant={statusMeta.variant} size="sm">
                                {statusMeta.label}
                              </Badge>
                              {matchMeta && (
                                <Badge variant={matchMeta.variant} size="sm">
                                  {matchMeta.label}
                                </Badge>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 pr-3">
                            {refundMeta ? (
                              <Badge variant={refundMeta.variant} size="sm">
                                {refundMeta.label}
                              </Badge>
                            ) : (
                              <span className="text-xs text-orca-ink-muted">Belum diajukan</span>
                            )}
                          </td>
                          <td className="py-3.5 text-right">
                            <Button
                              variant={isSelected ? 'primary' : 'secondary'}
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedIncidentId(item.id);
                                if (isOperator) {
                                  setResolveModalIncident(item);
                                }
                              }}
                            >
                              <ClipboardCheck className="h-4 w-4" strokeWidth={2} />
                              <span>{isOperator ? 'Tindak Lanjut' : 'Lihat Detail'}</span>
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Kartu Mobile (<768px) sesuai wf35 Mobile */}
              <div className="mt-4 space-y-3 md:hidden">
                {filteredIncidents.map((item) => {
                  const statusMeta = INCIDENT_STATUS_META[item.status];
                  const isSelected = activeIncident?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-orca-input border p-4 ${
                        isSelected
                          ? 'border-orca-secondary bg-orca-status-info-bg/40'
                          : 'border-orca-border-subtle bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-heading text-sm font-bold text-orca-ink-heading">
                            {item.sourceTransactionLabel}
                          </p>
                          <p className="mt-0.5 text-xs text-orca-ink-muted tabular-nums">
                            Ref: {item.internalReference ?? item.ticketCode}
                          </p>
                        </div>
                        <Badge variant={statusMeta.variant} size="sm">
                          {statusMeta.label}
                        </Badge>
                      </div>
                      <p className="mt-2 text-xs text-orca-ink-muted tabular-nums">
                        {item.occurredAtLabel}
                        {item.amountIdr != null ? ` · ${formatRupiah(item.amountIdr)}` : ''}
                      </p>
                      <div className="mt-3 flex gap-2">
                        <Button
                          variant="secondary"
                          onClick={() => setSelectedIncidentId(item.id)}
                          className="w-full"
                        >
                          Lihat Detail
                        </Button>
                        {isOperator && (
                          <Button
                            variant="primary"
                            onClick={() => {
                              setSelectedIncidentId(item.id);
                              setResolveModalIncident(item);
                            }}
                            className="w-full"
                          >
                            Selesaikan
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </Card>
      )}

      {/* Empty State bila belum ada insiden */}
      {data.incidents.length === 0 && (
        <ReconciliationEmptyState
          mode={data.accessMode}
          onSimulate={handleSimulateFailure}
          isSimulating={isSimulatingFailure}
        />
      )}

      {/* Panel Pemeriksaan Detail Transaksi & Perbandingan Rekonsiliasi */}
      {activeIncident && (
        <ReconciliationDetailPanel
          incident={activeIncident}
          accessMode={data.accessMode}
          isRefreshingRefund={isRefreshingRefund}
          onOpenResolveModal={(inc) => setResolveModalIncident(inc)}
          onOpenRefundModal={(inc) => setRefundModalIncident(inc)}
          onRefreshRefundStatus={handleRefreshRefundStatus}
        />
      )}

      {/* Modal Penyelesaian Admin Operasional */}
      <ReconciliationResolutionModal
        isOpen={Boolean(resolveModalIncident)}
        incident={resolveModalIncident}
        isSubmitting={isSubmittingResolution}
        onClose={() => setResolveModalIncident(null)}
        onSubmit={handleSubmitResolution}
      />

      {/* Modal Pengajuan Refund Pengguna */}
      <UserRefundRequestModal
        isOpen={Boolean(refundModalIncident)}
        incident={refundModalIncident}
        isSubmitting={isSubmittingRefund}
        onClose={() => setRefundModalIncident(null)}
        onSubmit={handleSubmitUserRefund}
      />
    </div>
  );
}
