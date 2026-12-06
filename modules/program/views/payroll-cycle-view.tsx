'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Info,
  Play,
  RefreshCw,
  Search,
} from 'lucide-react';
import { CompanyDashboardShell } from '@/modules/dashboard/components/company-dashboard-shell';
import { Badge, Button, Card } from '@/shared/components/ui';
import { formatRupiah } from '@/shared/lib/format';
import {
  executePayrollCycleAction,
  loadPayrollCycleWorkspaceAction,
  revalidatePayrollContributionAction,
} from '../actions/payroll-cycle-action';
import {
  getContributionBadgeMeta,
  PayrollCycleDetailPanel,
} from '../components/payroll-cycle-detail-panel';
import {
  PayrollStatusScreen,
  PayrollWorkspaceSkeleton,
} from '../components/payroll-status-screen';
import { HRIS_INTEGRATION_PATH } from '../constants/hris-integration';
import {
  PAYROLL_BATCH_STATUS_LABELS,
  PAYROLL_COPY as C,
  PAYROLL_CYCLE_SCENARIO_OPTIONS,
  PAYROLL_SETTLEMENT_PATH,
} from '../constants/payroll-cycle';
import type {
  PayrollCycleBatchItem,
  PayrollCycleInitialState,
  PayrollCycleSimulationScenario,
} from '../types/payroll-cycle';

interface PayrollCycleViewProps {
  initialState: PayrollCycleInitialState;
}

type BannerTone = 'success' | 'error' | 'warning' | 'info';

interface BannerState {
  tone: BannerTone;
  message: string;
}

export function PayrollCycleView({ initialState }: PayrollCycleViewProps) {
  const [screenState, setScreenState] =
    React.useState<PayrollCycleInitialState>(initialState);
  const [selectedPeriod, setSelectedPeriod] = React.useState<string>(() =>
    initialState.kind === 'ready' ? initialState.data.activePeriod : ''
  );
  const [searchQuery, setSearchQuery] = React.useState('');
  const [scenario, setScenario] =
    React.useState<PayrollCycleSimulationScenario>('normal');
  const [selectedContributionId, setSelectedContributionId] = React.useState<
    string | null
  >(null);
  const [banner, setBanner] = React.useState<BannerState | null>(null);
  const [isReloading, setIsReloading] = React.useState(false);
  const [isExecuting, setIsExecuting] = React.useState(false);
  const [isRevalidating, setIsRevalidating] = React.useState(false);
  const [isSessionExpired, setIsSessionExpired] = React.useState(false);

  const shellUser =
    screenState.kind === 'ready' ? screenState.data.user : screenState.sessionUser;

  const reloadWorkspace = React.useCallback(
    async (opts?: { companyId?: string; period?: string; keepBanner?: boolean }) => {
      setIsReloading(true);
      if (!opts?.keepBanner) setBanner(null);

      try {
        const res = await loadPayrollCycleWorkspaceAction({
          companyId: opts?.companyId,
          period: opts?.period,
        });

        if (!res.ok) {
          if (res.code === 'UNAUTHENTICATED') {
            setIsSessionExpired(true);
            return;
          }
          if (res.code === 'FORBIDDEN_NO_PERMISSION') {
            setScreenState({
              kind: 'unauthorized_role',
              sessionUser: shellUser,
              message: res.message,
              fallbackPath: res.fallbackPath,
              fallbackLabel: res.fallbackLabel,
            });
            return;
          }
          if (res.code === 'FORBIDDEN_ORG_SCOPE') {
            setScreenState({
              kind: 'cross_org_forbidden',
              sessionUser: shellUser,
              message: res.message,
            });
            return;
          }
          setBanner({ tone: 'error', message: res.message });
          return;
        }

        setIsSessionExpired(false);
        setScreenState({ kind: 'ready', data: res.data });
        setSelectedPeriod(res.data.activePeriod);
        setSelectedContributionId(null);
      } finally {
        setIsReloading(false);
      }
    },
    [shellUser]
  );

  const upsertBatchInWorkspace = React.useCallback(
    (batch: PayrollCycleBatchItem) => {
      setScreenState((prev) => {
        if (prev.kind !== 'ready') return prev;
        const exists = prev.data.batches.some((b) => b.id === batch.id);
        const nextBatches = exists
          ? prev.data.batches.map((b) => (b.id === batch.id ? batch : b))
          : [batch, ...prev.data.batches];
        return {
          kind: 'ready',
          data: {
            ...prev.data,
            activePeriod: batch.payrollPeriod,
            batches: nextBatches,
            currentBatch: batch,
          },
        };
      });
      setSelectedPeriod(batch.payrollPeriod);
    },
    []
  );

  const handleExecuteCycle = React.useCallback(async () => {
    if (screenState.kind !== 'ready') return;
    setIsExecuting(true);
    setBanner(null);

    try {
      const connected = screenState.data.connectedIntegrations.find(
        (item) => item.status === 'connected'
      );

      const res = await executePayrollCycleAction({
        companyId: screenState.data.company.companyId,
        payrollPeriod: selectedPeriod || screenState.data.activePeriod,
        integrationId: connected?.id,
        simulationScenario: scenario,
      });

      if (!res.ok) {
        if (res.code === 'UNAUTHENTICATED') {
          setIsSessionExpired(true);
          return;
        }
        setBanner({
          tone: res.code === 'NO_CONNECTED_SANDBOX' ? 'warning' : 'error',
          message: res.message,
        });
        return;
      }

      upsertBatchInWorkspace(res.batch);
      setSelectedContributionId(null);
      setBanner({
        tone: res.duplicatePrevented || res.noEligibleInstructions ? 'info' : 'success',
        message: res.message,
      });
    } finally {
      setIsExecuting(false);
    }
  }, [scenario, screenState, selectedPeriod, upsertBatchInWorkspace]);

  const handleRevalidateContribution = React.useCallback(
    async (contributionId: string) => {
      if (screenState.kind !== 'ready') return;
      setIsRevalidating(true);
      setBanner(null);

      try {
        const res = await revalidatePayrollContributionAction({
          companyId: screenState.data.company.companyId,
          contributionId,
        });

        if (!res.ok) {
          if (res.code === 'UNAUTHENTICATED') {
            setIsSessionExpired(true);
            return;
          }
          setBanner({ tone: 'error', message: res.message });
          return;
        }

        upsertBatchInWorkspace(res.batch);
        setBanner({ tone: 'success', message: res.message });
      } finally {
        setIsRevalidating(false);
      }
    },
    [screenState, upsertBatchInWorkspace]
  );

  if (isSessionExpired) {
    return (
      <CompanyDashboardShell user={shellUser} activeNav="payroll_cycle">
        <PayrollStatusScreen variant="session_expired" message={C.sessionExpired} />
      </CompanyDashboardShell>
    );
  }

  if (screenState.kind !== 'ready') {
    return (
      <CompanyDashboardShell user={shellUser} activeNav="payroll_cycle">
        <PayrollStatusScreen
          variant={screenState.kind}
          message={screenState.message}
          fallbackPath={
            screenState.kind === 'unauthorized_role'
              ? screenState.fallbackPath
              : '/dashboard/perusahaan'
          }
          fallbackLabel={
            screenState.kind === 'unauthorized_role'
              ? screenState.fallbackLabel
              : 'Kembali ke Dashboard'
          }
          onRetry={screenState.kind === 'load_failed' ? () => reloadWorkspace() : undefined}
          isRetrying={isReloading}
        />
      </CompanyDashboardShell>
    );
  }

  const { data } = screenState;
  const activeBatch =
    data.batches.find((b) => b.payrollPeriod === selectedPeriod) ??
    data.currentBatch;
  const hasConnectedSandbox = data.connectedIntegrations.some(
    (item) => item.status === 'connected'
  );

  const selectedContribution =
    activeBatch?.contributions.find((c) => c.id === selectedContributionId) ?? null;

  const filteredContributions = (activeBatch?.contributions ?? []).filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.employeeName.toLowerCase().includes(q) ||
      (item.employeeNumber ?? '').toLowerCase().includes(q) ||
      item.referenceCode.toLowerCase().includes(q) ||
      item.productName.toLowerCase().includes(q)
    );
  });

  const failedAndReviewCount =
    (activeBatch?.failedCount ?? 0) + (activeBatch?.needsReviewCount ?? 0);

  return (
    <CompanyDashboardShell user={data.user} activeNav="payroll_cycle">
      <div className="space-y-5">
        {/* Header Halaman */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-2xl font-bold tracking-tight text-orca-ink-heading lg:text-[28px]">
                {C.cyclePageTitle}
              </h1>
              <Badge variant="accent" size="sm">
                SANDBOX
              </Badge>
            </div>
            <p className="mt-1 text-sm text-orca-ink-muted">{C.cyclePageSubtitle}</p>
            <p className="mt-1 text-xs font-medium text-orca-ink-body">
              Organisasi: <span className="font-semibold text-orca-ink-heading">{data.company.legalName}</span>
              {data.company.accessRole === 'integration_officer'
                ? ' · Petugas Integrasi'
                : ' · Admin Perusahaan'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {data.organizations.length > 1 ? (
              <label className="flex min-h-[48px] items-center rounded-orca-input border-[1.5px] border-orca-border bg-white px-3 text-sm focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25">
                <span className="sr-only">Pilih Organisasi</span>
                <select
                  aria-label="Pilih Organisasi"
                  value={data.company.companyId}
                  onChange={(e) =>
                    reloadWorkspace({
                      companyId: e.target.value,
                      period: selectedPeriod,
                    })
                  }
                  className="min-h-[44px] bg-transparent font-semibold text-orca-ink-heading outline-none"
                >
                  {data.organizations.map((org) => (
                    <option key={org.companyId} value={org.companyId}>
                      {org.legalName}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <Button
              variant="secondary"
              onClick={() =>
                reloadWorkspace({
                  companyId: data.company.companyId,
                  period: selectedPeriod,
                })
              }
              isLoading={isReloading}
            >
              <RefreshCw className="mr-2 h-4 w-4" strokeWidth={2} aria-hidden="true" />
              {C.cycleReloadButton}
            </Button>
          </div>
        </div>

        {/* Banner Mode Sandbox (Wajib sesuai wf32 & mo32) */}
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-orca-status-info/40 bg-orca-status-info-bg p-4 text-sm text-orca-ink-heading"
        >
          <Info
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{C.cycleSandboxBanner}</p>
        </div>

        {/* Banner umpan balik aksi */}
        {banner ? (
          <div
            role="alert"
            className={`flex items-start gap-3 rounded-xl border p-4 text-sm text-orca-ink-heading ${
              banner.tone === 'success'
                ? 'border-orca-status-success/40 bg-orca-status-success-bg'
                : banner.tone === 'warning'
                  ? 'border-orca-status-warning/40 bg-orca-status-warning-bg'
                  : banner.tone === 'error'
                    ? 'border-orca-status-error/40 bg-orca-status-error-bg'
                    : 'border-orca-status-info/40 bg-orca-status-info-bg'
            }`}
          >
            {banner.tone === 'success' ? (
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-success"
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : banner.tone === 'warning' ? (
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-warning"
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : banner.tone === 'error' ? (
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : (
              <Info
                className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
                strokeWidth={2}
                aria-hidden="true"
              />
            )}
            <p>{banner.message}</p>
          </div>
        ) : null}

        {/* Peringatan bila belum ada koneksi HRIS Sandbox */}
        {!hasConnectedSandbox ? (
          <Card className="border-orca-status-warning/40 bg-orca-status-warning-bg">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-warning"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <p className="text-sm text-orca-ink-heading">{C.noConnectedSandbox}</p>
              </div>
              <Link href={HRIS_INTEGRATION_PATH} className="shrink-0">
                <Button variant="secondary">Buka Integrasi HRIS</Button>
              </Link>
            </div>
          </Card>
        ) : null}

        {isReloading ? (
          <PayrollWorkspaceSkeleton />
        ) : selectedContribution ? (
          <PayrollCycleDetailPanel
            contribution={selectedContribution}
            canManage={data.company.canManage}
            isRevalidating={isRevalidating}
            onRevalidate={handleRevalidateContribution}
            onBack={() => setSelectedContributionId(null)}
          />
        ) : (
          <>
            {/* Panel Kontrol Periode, Pencarian, Skenario & Eksekusi Siklus */}
            <Card>
              <div className="grid gap-3 md:grid-cols-12">
                <label className="flex min-h-[48px] items-center rounded-orca-input border-[1.5px] border-orca-border bg-white px-4 focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 md:col-span-3">
                  <span className="sr-only">Periode Payroll</span>
                  <select
                    aria-label="Periode Payroll"
                    value={selectedPeriod}
                    onChange={(e) => {
                      const nextPeriod = e.target.value;
                      setSelectedPeriod(nextPeriod);
                      setSelectedContributionId(null);
                      reloadWorkspace({
                        companyId: data.company.companyId,
                        period: nextPeriod,
                      });
                    }}
                    className="min-h-[44px] w-full bg-transparent text-sm font-semibold text-orca-ink-heading outline-none"
                  >
                    {data.availablePeriods.map((p) => (
                      <option key={p.value} value={p.value}>
                        Periode: {p.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex min-h-[48px] items-center rounded-orca-input border-[1.5px] border-orca-border bg-white px-4 focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 md:col-span-4">
                  <Search
                    className="mr-2.5 h-5 w-5 shrink-0 text-orca-ink-muted"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span className="sr-only">Cari peserta</span>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari peserta..."
                    className="min-h-[44px] w-full bg-transparent text-sm text-orca-ink-heading placeholder:text-orca-ink-muted outline-none"
                  />
                </label>

                <label className="flex min-h-[48px] items-center rounded-orca-input border-[1.5px] border-orca-border bg-white px-4 focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 md:col-span-5">
                  <span className="sr-only">Mode Simulasi Sandbox</span>
                  <select
                    aria-label="Mode Simulasi Sandbox"
                    value={scenario}
                    onChange={(e) =>
                      setScenario(e.target.value as PayrollCycleSimulationScenario)
                    }
                    className="min-h-[44px] w-full bg-transparent text-sm text-orca-ink-heading outline-none"
                  >
                    {PAYROLL_CYCLE_SCENARIO_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-orca-border-subtle pt-4">
                <p className="text-xs text-orca-ink-muted">
                  Instruksi berkala berstatus <strong className="text-orca-ink-heading">ACTIVE</strong> saat ini:{' '}
                  <strong className="text-orca-ink-heading tabular-nums">
                    {data.activeInstructionsPreview.length} peserta
                  </strong>
                  .
                </p>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="primary"
                    onClick={handleExecuteCycle}
                    isLoading={isExecuting}
                    disabled={!data.company.canManage || !hasConnectedSandbox}
                  >
                    <Play className="mr-2 h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    {isExecuting ? C.cycleExecutingButton : C.cycleExecuteButton}
                  </Button>

                  {activeBatch && activeBatch.confirmedCount > 0 ? (
                    <Link
                      href={`${PAYROLL_SETTLEMENT_PATH}?batchId=${encodeURIComponent(activeBatch.id)}`}
                    >
                      <Button variant="secondary">
                        <span>{C.cycleToSettlementCta}</span>
                        <ArrowRight
                          className="ml-2 h-4 w-4"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </Button>
                    </Link>
                  ) : null}
                </div>
              </div>
            </Card>

            {/* Ringkasan Batch & Daftar Peserta (wf32 & mo32) */}
            {activeBatch ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-orca-pill border border-orca-status-success/40 bg-orca-status-success-bg px-4 py-2 text-sm font-semibold text-orca-ink-heading tabular-nums">
                    Terkonfirmasi {activeBatch.confirmedCount}
                  </span>
                  <span className="rounded-orca-pill border border-orca-status-warning/40 bg-orca-status-warning-bg px-4 py-2 text-sm font-semibold text-orca-ink-heading tabular-nums">
                    Menunggu {activeBatch.pendingCount}
                  </span>
                  <span className="rounded-orca-pill border border-orca-status-error/40 bg-orca-status-error-bg px-4 py-2 text-sm font-semibold text-orca-ink-heading tabular-nums">
                    Gagal / Perlu Periksa {failedAndReviewCount}
                  </span>
                  <span className="rounded-orca-pill border border-orca-border-subtle bg-white px-4 py-2 text-sm font-semibold text-orca-ink-heading tabular-nums">
                    Total Terkonfirmasi: {formatRupiah(activeBatch.totalConfirmedAmountIdr)}
                  </span>
                </div>

                <Card className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs text-orca-ink-muted">Batch Siklus Payroll</p>
                      <p className="font-heading text-base font-bold text-orca-ink-heading tabular-nums">
                        {activeBatch.referenceCode} · {activeBatch.payrollPeriodLabel}
                      </p>
                    </div>
                    <Badge
                      variant={
                        activeBatch.status === 'COMPLETED'
                          ? 'success'
                          : activeBatch.status === 'FAILED'
                            ? 'error'
                            : activeBatch.status === 'NO_ELIGIBLE_INSTRUCTIONS'
                              ? 'muted'
                              : 'warning'
                      }
                    >
                      {PAYROLL_BATCH_STATUS_LABELS[activeBatch.status]}
                    </Badge>
                  </div>
                  <div className="mt-3 grid gap-2 text-xs text-orca-ink-muted sm:grid-cols-3">
                    <span>
                      Koneksi Sandbox:{' '}
                      <strong className="text-orca-ink-body">
                        {activeBatch.integrationName ?? 'HRIS Sandbox'}
                      </strong>
                    </span>
                    <span>
                      Sudah Diselesaikan (PB-33):{' '}
                      <strong className="text-orca-ink-body tabular-nums">
                        {activeBatch.settledCount} / {activeBatch.confirmedCount} peserta
                      </strong>
                    </span>
                    <span>
                      Selesai Diproses:{' '}
                      <strong className="text-orca-ink-body tabular-nums">
                        {activeBatch.completedAtLabel ?? 'Menunggu konfirmasi'}
                      </strong>
                    </span>
                  </div>
                </Card>

                <Card className="overflow-hidden !p-0">
                  <div className="hidden min-h-[48px] grid-cols-[1.5fr_1fr_1fr_1.1fr] items-center gap-x-4 bg-orca-surface-muted px-5 text-xs font-semibold text-orca-ink-muted sm:grid">
                    <span>Peserta</span>
                    <span>Instruksi</span>
                    <span>Hasil</span>
                    <span>Status</span>
                  </div>

                  {filteredContributions.length > 0 ? (
                    filteredContributions.map((item) => {
                      const b = getContributionBadgeMeta(item.contributionStatus);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedContributionId(item.id)}
                          className="grid min-h-[56px] w-full grid-cols-[1fr_auto] items-center gap-x-4 border-t border-orca-border-subtle px-5 py-3 text-left text-sm transition-colors hover:bg-orca-surface-canvas focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-orca-accent/30 sm:grid-cols-[1.5fr_1fr_1fr_1.1fr]"
                        >
                          <span className="min-w-0">
                            <b className="block truncate text-orca-ink-heading">
                              {item.employeeName}
                            </b>
                            <span className="block truncate text-xs text-orca-ink-muted tabular-nums">
                              {item.referenceCode} · {item.productName}
                            </span>
                            <span className="mt-0.5 block text-xs text-orca-ink-body tabular-nums sm:hidden">
                              {formatRupiah(item.expectedAmountIdr)} ·{' '}
                              {item.deductedAmountIdr != null
                                ? formatRupiah(item.deductedAmountIdr)
                                : '—'}
                            </span>
                          </span>

                          <span className="hidden font-medium text-orca-ink-body tabular-nums sm:block">
                            {formatRupiah(item.expectedAmountIdr)}
                          </span>

                          <span className="hidden font-semibold text-orca-ink-heading tabular-nums sm:block">
                            {item.deductedAmountIdr != null
                              ? formatRupiah(item.deductedAmountIdr)
                              : '—'}
                          </span>

                          <span className="justify-self-end sm:justify-self-start">
                            <Badge variant={b.variant} size="sm">
                              {b.label}
                            </Badge>
                          </span>
                        </button>
                      );
                    })
                  ) : (
                    <p className="border-t border-orca-border-subtle px-5 py-8 text-center text-sm text-orca-ink-muted">
                      {activeBatch.contributions.length === 0
                        ? C.cycleNoInstructionsBanner
                        : 'Tidak ada peserta yang cocok dengan kata kunci pencarian Anda.'}
                    </p>
                  )}

                  <div className="flex items-center justify-between border-t border-orca-border-subtle px-5 py-3 text-xs text-orca-ink-muted">
                    <span className="tabular-nums">
                      Menampilkan {filteredContributions.length} dari{' '}
                      {activeBatch.contributions.length} peserta · Klik baris untuk lihat
                      validasi detail
                    </span>
                  </div>
                </Card>
              </>
            ) : (
              <Card className="py-10 text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orca-surface-muted text-orca-secondary">
                  <CalendarClock className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-heading text-lg font-semibold text-orca-ink-heading">
                  {C.cycleEmptyTitle}
                </h2>
                <p className="mx-auto mt-1 max-w-md text-sm text-orca-ink-body">
                  {C.cycleEmptyDescription}
                </p>

                {data.activeInstructionsPreview.length > 0 ? (
                  <div className="mx-auto mt-6 max-w-2xl rounded-xl border border-orca-border-subtle bg-orca-surface-canvas p-4 text-left">
                    <p className="text-xs font-semibold uppercase tracking-wider text-orca-ink-muted">
                      Pratinjau Instruksi Aktif Siap Diagregasi (
                      {data.activeInstructionsPreview.length})
                    </p>
                    <ul className="mt-2 divide-y divide-orca-border-subtle text-sm">
                      {data.activeInstructionsPreview.slice(0, 5).map((inst) => (
                        <li
                          key={inst.instructionId}
                          className="flex items-center justify-between gap-3 py-2"
                        >
                          <span className="min-w-0">
                            <b className="block truncate text-orca-ink-heading">
                              {inst.employeeName}
                            </b>
                            <span className="block text-xs text-orca-ink-muted">
                              {inst.referenceCode} · {inst.productName}
                            </span>
                          </span>
                          <span className="shrink-0 font-semibold text-orca-ink-heading tabular-nums">
                            {inst.estimatedAmountIdr != null
                              ? formatRupiah(inst.estimatedAmountIdr)
                              : 'Menunggu gaji'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </Card>
            )}

            {/* Catatan Footer (wf32 & mo32) */}
            <p className="flex items-start gap-2 text-xs text-orca-ink-muted">
              <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>{C.cycleFooterDisclaimer}</span>
            </p>
          </>
        )}
      </div>
    </CompanyDashboardShell>
  );
}
