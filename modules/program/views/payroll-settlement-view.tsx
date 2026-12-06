'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Info,
  Landmark,
  RefreshCw,
  Send,
} from 'lucide-react';
import { CompanyDashboardShell } from '@/modules/dashboard/components/company-dashboard-shell';
import { Badge, Button, Card } from '@/shared/components/ui';
import { formatRupiah } from '@/shared/lib/format';
import {
  checkPayrollSettlementStatusAction,
  disbursePayrollBatchAction,
  loadPayrollSettlementWorkspaceAction,
} from '../actions/payroll-settlement-action';
import {
  getSettlementBadgeMeta,
  PayrollSettlementDetailPanel,
} from '../components/payroll-settlement-detail-panel';
import {
  PayrollStatusScreen,
  PayrollWorkspaceSkeleton,
} from '../components/payroll-status-screen';
import {
  PAYROLL_COPY as C,
  PAYROLL_CYCLE_PATH,
  PAYROLL_SETTLEMENT_SCENARIO_OPTIONS,
} from '../constants/payroll-cycle';
import type {
  PayrollSettlementInitialState,
  PayrollSettlementSimulationScenario,
} from '../types/payroll-cycle';

interface PayrollSettlementViewProps {
  initialState: PayrollSettlementInitialState;
}

type StatusFilter = 'ALL' | 'RECEIVED' | 'PROCESSING' | 'NEEDS_REVIEW' | 'FAILED';

type BannerTone = 'success' | 'error' | 'warning' | 'info';

interface BannerState {
  tone: BannerTone;
  message: string;
}

export function PayrollSettlementView({ initialState }: PayrollSettlementViewProps) {
  const [screenState, setScreenState] =
    React.useState<PayrollSettlementInitialState>(initialState);
  const [selectedBatchId, setSelectedBatchId] = React.useState<string>(() =>
    initialState.kind === 'ready' ? initialState.data.selectedBatchId ?? '' : ''
  );
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('ALL');
  const [scenario, setScenario] =
    React.useState<PayrollSettlementSimulationScenario>('settled');
  const [selectedSettlementId, setSelectedSettlementId] = React.useState<
    string | null
  >(null);
  const [banner, setBanner] = React.useState<BannerState | null>(null);
  const [isReloading, setIsReloading] = React.useState(false);
  const [isDisbursing, setIsDisbursing] = React.useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = React.useState(false);
  const [isSessionExpired, setIsSessionExpired] = React.useState(false);

  const shellUser =
    screenState.kind === 'ready' ? screenState.data.user : screenState.sessionUser;

  const reloadWorkspace = React.useCallback(
    async (opts?: { companyId?: string; batchId?: string; keepBanner?: boolean }) => {
      setIsReloading(true);
      if (!opts?.keepBanner) setBanner(null);

      try {
        const res = await loadPayrollSettlementWorkspaceAction({
          companyId: opts?.companyId,
          batchId: opts?.batchId,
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
        setSelectedBatchId(res.data.selectedBatchId ?? '');
      } finally {
        setIsReloading(false);
      }
    },
    [shellUser]
  );

  const handleDisburseBatch = React.useCallback(async () => {
    if (screenState.kind !== 'ready' || !selectedBatchId) return;
    setIsDisbursing(true);
    setBanner(null);

    try {
      const res = await disbursePayrollBatchAction({
        companyId: screenState.data.company.companyId,
        batchId: selectedBatchId,
        settlementScenario: scenario,
      });

      if (!res.ok) {
        if (res.code === 'UNAUTHENTICATED') {
          setIsSessionExpired(true);
          return;
        }
        setBanner({
          tone: res.code === 'CONTRIBUTION_NOT_CONFIRMED' ? 'warning' : 'error',
          message: res.message,
        });
        return;
      }

      const tone: BannerTone =
        res.settledCount > 0
          ? 'success'
          : res.duplicatePreventedCount > 0 && res.processedCount === 0
            ? 'info'
            : res.needsReviewCount > 0 || res.failedCount > 0
              ? 'error'
              : 'warning';

      setBanner({ tone, message: res.message });
      await reloadWorkspace({
        companyId: screenState.data.company.companyId,
        batchId: selectedBatchId,
        keepBanner: true,
      });
    } finally {
      setIsDisbursing(false);
    }
  }, [reloadWorkspace, scenario, screenState, selectedBatchId]);

  const handleCheckSettlementStatus = React.useCallback(
    async (settlementId: string) => {
      if (screenState.kind !== 'ready') return;
      setIsCheckingStatus(true);
      setBanner(null);

      try {
        const res = await checkPayrollSettlementStatusAction({
          companyId: screenState.data.company.companyId,
          settlementId,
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
          tone: res.alreadySettled ? 'info' : 'success',
          message: res.message,
        });
        await reloadWorkspace({
          companyId: screenState.data.company.companyId,
          batchId: selectedBatchId || undefined,
          keepBanner: true,
        });
      } finally {
        setIsCheckingStatus(false);
      }
    },
    [reloadWorkspace, screenState, selectedBatchId]
  );

  if (isSessionExpired) {
    return (
      <CompanyDashboardShell user={shellUser} activeNav="payroll_settlement">
        <PayrollStatusScreen variant="session_expired" message={C.sessionExpired} />
      </CompanyDashboardShell>
    );
  }

  if (screenState.kind !== 'ready') {
    return (
      <CompanyDashboardShell user={shellUser} activeNav="payroll_settlement">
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
  const currentBatch = data.currentBatchSummary;
  const selectedSettlement =
    data.settlements.find((s) => s.id === selectedSettlementId) ?? null;

  const filteredSettlements = data.settlements.filter((item) => {
    if (statusFilter === 'ALL') return true;
    const cat = getSettlementBadgeMeta(item).category;
    if (statusFilter === 'PROCESSING') {
      return cat === 'PROCESSING' || cat === 'PENDING_INQUIRY';
    }
    return cat === statusFilter;
  });

  return (
    <CompanyDashboardShell user={data.user} activeNav="payroll_settlement">
      <div className="space-y-5">
        {/* Header Halaman */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-2xl font-bold tracking-tight text-orca-ink-heading lg:text-[28px]">
                {C.settlementPageTitle}
              </h1>
              <Badge variant="accent" size="sm">
                SANDBOX
              </Badge>
            </div>
            <p className="mt-1 text-sm text-orca-ink-muted">
              {C.settlementPageSubtitle}
            </p>
            <p className="mt-1 text-xs font-medium text-orca-ink-body">
              Organisasi:{' '}
              <span className="font-semibold text-orca-ink-heading">
                {data.company.legalName}
              </span>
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
                  onChange={(e) => {
                    setSelectedSettlementId(null);
                    reloadWorkspace({ companyId: e.target.value });
                  }}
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

            <Link href={PAYROLL_CYCLE_PATH}>
              <Button variant="secondary">
                <ArrowLeft className="mr-2 h-4 w-4" strokeWidth={2} aria-hidden="true" />
                Siklus Payroll
              </Button>
            </Link>

            <Button
              variant="secondary"
              onClick={() =>
                reloadWorkspace({
                  companyId: data.company.companyId,
                  batchId: selectedBatchId || undefined,
                })
              }
              isLoading={isReloading}
            >
              <RefreshCw className="mr-2 h-4 w-4" strokeWidth={2} aria-hidden="true" />
              Muat Ulang
            </Button>
          </div>
        </div>

        {/* Banner Mode Sandbox (wf33 & mo33) */}
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-orca-status-info/40 bg-orca-status-info-bg p-4 text-sm text-orca-ink-heading"
        >
          <Info
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{C.settlementSandboxBanner}</p>
        </div>

        {/* Banner umpan balik */}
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

        {isReloading ? (
          <PayrollWorkspaceSkeleton />
        ) : selectedSettlement ? (
          <PayrollSettlementDetailPanel
            settlement={selectedSettlement}
            canManage={data.company.canManage}
            isChecking={isCheckingStatus}
            onCheckStatus={handleCheckSettlementStatus}
            onBack={() => setSelectedSettlementId(null)}
          />
        ) : data.batches.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orca-surface-muted text-orca-secondary">
              <Landmark className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-heading text-lg font-semibold text-orca-ink-heading">
              {C.settlementEmptyTitle}
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-orca-ink-body">
              {C.settlementEmptyDescription}
            </p>
            <div className="mt-6">
              <Link href={PAYROLL_CYCLE_PATH}>
                <Button variant="primary">Buka Siklus Payroll (PB-32)</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <>
            {/* Filter Batch, Status, Skenario & Tombol Penyaluran */}
            <Card>
              <div className="grid gap-3 md:grid-cols-12">
                <label className="flex min-h-[48px] items-center rounded-orca-input border-[1.5px] border-orca-border bg-white px-4 focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 md:col-span-4">
                  <span className="sr-only">Pilih Batch Periode</span>
                  <select
                    aria-label="Pilih Batch Periode"
                    value={selectedBatchId}
                    onChange={(e) => {
                      const nextBatchId = e.target.value;
                      setSelectedBatchId(nextBatchId);
                      setSelectedSettlementId(null);
                      reloadWorkspace({
                        companyId: data.company.companyId,
                        batchId: nextBatchId,
                      });
                    }}
                    className="min-h-[44px] w-full bg-transparent text-sm font-semibold text-orca-ink-heading outline-none"
                  >
                    {data.batches.map((b) => (
                      <option key={b.batchId} value={b.batchId}>
                        {b.payrollPeriodLabel} — {b.batchReferenceCode}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex min-h-[48px] items-center rounded-orca-input border-[1.5px] border-orca-border bg-white px-4 focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 md:col-span-3">
                  <span className="sr-only">Filter Status</span>
                  <select
                    aria-label="Filter Status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                    className="min-h-[44px] w-full bg-transparent text-sm text-orca-ink-heading outline-none"
                  >
                    <option value="ALL">Status: Semua</option>
                    <option value="RECEIVED">Dana Diterima</option>
                    <option value="PROCESSING">Diproses</option>
                    <option value="NEEDS_REVIEW">Perlu Pemeriksaan</option>
                    <option value="FAILED">Gagal</option>
                  </select>
                </label>

                <label className="flex min-h-[48px] items-center rounded-orca-input border-[1.5px] border-orca-border bg-white px-4 focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 md:col-span-5">
                  <span className="sr-only">Mode Simulasi Settlement</span>
                  <select
                    aria-label="Mode Simulasi Settlement"
                    value={scenario}
                    onChange={(e) =>
                      setScenario(
                        e.target.value as PayrollSettlementSimulationScenario
                      )
                    }
                    className="min-h-[44px] w-full bg-transparent text-sm text-orca-ink-heading outline-none"
                  >
                    {PAYROLL_SETTLEMENT_SCENARIO_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {currentBatch ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-orca-border-subtle pt-4">
                  <p className="text-xs text-orca-ink-muted">
                    Kontribusi terkonfirmasi siap disalurkan:{' '}
                    <strong className="text-orca-ink-heading tabular-nums">
                      {currentBatch.unsettledConfirmedCount} dari{' '}
                      {currentBatch.confirmedContributionsCount} peserta
                    </strong>{' '}
                    (Total {formatRupiah(currentBatch.totalConfirmedAmountIdr)}).
                  </p>

                  <Button
                    variant="primary"
                    onClick={handleDisburseBatch}
                    isLoading={isDisbursing}
                    disabled={
                      !data.company.canManage ||
                      currentBatch.confirmedContributionsCount === 0
                    }
                  >
                    <Send className="mr-2 h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    {isDisbursing
                      ? C.settlementDisbursingButton
                      : C.settlementDisburseButton}
                  </Button>
                </div>
              ) : null}
            </Card>

            {/* Ringkasan Status & Bukti Penyaluran Batch (wf33 & mo33) */}
            {currentBatch ? (
              <>
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-orca-pill border border-orca-status-success/40 bg-orca-status-success-bg px-4 py-2 text-sm font-semibold text-orca-ink-heading tabular-nums">
                    Diterima {currentBatch.receivedCount}
                  </span>
                  <span className="rounded-orca-pill border border-orca-status-info/40 bg-orca-status-info-bg px-4 py-2 text-sm font-semibold text-orca-ink-heading tabular-nums">
                    Diproses {currentBatch.processingCount}
                  </span>
                  <span className="rounded-orca-pill border border-orca-status-warning/40 bg-orca-status-warning-bg px-4 py-2 text-sm font-semibold text-orca-ink-heading tabular-nums">
                    Perlu Periksa {currentBatch.needsReviewCount}
                  </span>
                  <span className="rounded-orca-pill border border-orca-status-error/40 bg-orca-status-error-bg px-4 py-2 text-sm font-semibold text-orca-ink-heading tabular-nums">
                    Gagal {currentBatch.failedCount}
                  </span>
                </div>

                {/* Kartu Bukti Penyaluran & Penyelesaian Dana Batch */}
                <Card>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-orca-ink-muted">
                        Bukti Penyaluran & Status Penyelesaian Batch
                      </p>
                      <h2 className="mt-0.5 font-heading text-lg font-bold text-orca-ink-heading tabular-nums">
                        {currentBatch.batchReferenceCode} ·{' '}
                        {currentBatch.payrollPeriodLabel}
                      </h2>
                    </div>
                    <Badge
                      variant={
                        currentBatch.receivedCount > 0 &&
                        currentBatch.unsettledConfirmedCount === 0
                          ? 'success'
                          : currentBatch.needsReviewCount > 0 ||
                              currentBatch.failedCount > 0
                            ? 'warning'
                            : 'info'
                      }
                    >
                      {currentBatch.receivedCount > 0 &&
                      currentBatch.unsettledConfirmedCount === 0
                        ? 'Batch Selesai (SETTLED)'
                        : currentBatch.receivedCount > 0
                          ? 'Sebagian Selesai'
                          : 'Belum Diselesaikan'}
                    </Badge>
                  </div>

                  <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-4">
                    <div>
                      <dt className="text-xs text-orca-ink-muted">
                        Total Dana Terselesaikan
                      </dt>
                      <dd className="mt-0.5 font-semibold text-orca-ink-heading tabular-nums">
                        {formatRupiah(currentBatch.totalSettledAmountIdr)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-orca-ink-muted">
                        Total Unit Dialokasikan (PB-20)
                      </dt>
                      <dd className="mt-0.5 font-semibold text-orca-status-success tabular-nums">
                        {currentBatch.totalAllocatedUnits.toLocaleString('id-ID', {
                          minimumFractionDigits: 4,
                          maximumFractionDigits: 4,
                        })}{' '}
                        unit
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-orca-ink-muted">Mitra Investasi</dt>
                      <dd className="mt-0.5 font-semibold text-orca-ink-heading">
                        {currentBatch.partnerNames.length > 0
                          ? currentBatch.partnerNames.join(', ')
                          : 'Menunggu penyaluran'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-orca-ink-muted">
                        Pembaruan Terakhir
                      </dt>
                      <dd className="mt-0.5 font-semibold text-orca-ink-heading tabular-nums">
                        {currentBatch.latestUpdatedLabel ?? '—'}
                      </dd>
                    </div>
                  </dl>
                </Card>

                {/* Tabel Daftar Penyelesaian Dana Peserta (wf33 & mo33) */}
                <Card className="overflow-hidden !p-0">
                  <div className="hidden min-h-[48px] grid-cols-[1.4fr_1fr_1fr_1.2fr] items-center gap-x-4 bg-orca-surface-muted px-5 text-xs font-semibold text-orca-ink-muted sm:grid">
                    <span>Peserta</span>
                    <span>Nominal</span>
                    <span>Diperbarui</span>
                    <span>Status</span>
                  </div>

                  {filteredSettlements.length > 0 ? (
                    filteredSettlements.map((item) => {
                      const b = getSettlementBadgeMeta(item);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedSettlementId(item.id)}
                          className="grid min-h-[56px] w-full grid-cols-[1fr_auto] items-center gap-x-4 border-t border-orca-border-subtle px-5 py-3 text-left text-sm transition-colors hover:bg-orca-surface-canvas focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-orca-accent/30 sm:grid-cols-[1.4fr_1fr_1fr_1.2fr]"
                        >
                          <span className="min-w-0">
                            <b className="block truncate text-orca-ink-heading">
                              {item.employeeName}
                            </b>
                            <span className="block truncate text-xs text-orca-ink-muted tabular-nums">
                              {item.referenceCode}
                              {item.allocatedUnits != null
                                ? ` · +${item.allocatedUnits.toLocaleString('id-ID', {
                                    minimumFractionDigits: 4,
                                    maximumFractionDigits: 4,
                                  })} unit`
                                : ''}
                            </span>
                            <span className="mt-0.5 block text-xs text-orca-ink-body tabular-nums sm:hidden">
                              {formatRupiah(item.expectedAmountIdr)} ·{' '}
                              {item.updatedAtLabel}
                            </span>
                          </span>

                          <span className="hidden font-semibold text-orca-ink-heading tabular-nums sm:block">
                            {formatRupiah(item.expectedAmountIdr)}
                          </span>

                          <span className="hidden text-xs text-orca-ink-body tabular-nums sm:block">
                            {item.updatedAtLabel}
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
                      {data.settlements.length === 0
                        ? 'Belum ada catatan penyaluran untuk batch ini. Klik "Salurkan & Selesaikan Dana Batch" untuk memulai simulasi settlement.'
                        : 'Tidak ada penyaluran dengan status ini.'}
                    </p>
                  )}

                  <div className="flex items-center justify-between border-t border-orca-border-subtle px-5 py-3 text-xs text-orca-ink-muted">
                    <span className="tabular-nums">
                      Menampilkan {filteredSettlements.length} dari{' '}
                      {data.settlements.length} penyaluran · Klik baris untuk lihat
                      validasi konfirmasi
                    </span>
                  </div>
                </Card>
              </>
            ) : null}

            {/* Catatan Footer (wf33 & mo33) */}
            <p className="flex items-start gap-2 text-xs text-orca-ink-muted">
              <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>{C.settlementFooterDisclaimer}</span>
            </p>
          </>
        )}
      </div>
    </CompanyDashboardShell>
  );
}
