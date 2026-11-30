'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  FlaskConical,
  Info,
  Receipt,
  RefreshCw,
} from 'lucide-react';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { Button, Card } from '@/shared/components/ui';
import {
  loadTransactionDetailAction,
  loadTransactionHistoryAction,
  simulateSandboxTransactionsAction,
} from '../actions/transaction-history-action';
import { ORCA_STREAM_PATH } from '../constants/orca-stream';
import {
  formatHistoryDateTime,
  TRANSACTION_HISTORY_COPY as C,
  TRANSACTION_HISTORY_DEFAULT_PAGE_SIZE,
} from '../constants/transaction-history';
import type {
  TransactionHistoryFilterParams,
  TransactionHistoryRecord,
  TransactionHistoryWorkspaceData,
} from '../types/transaction-history';
import { InvestmentShell } from '../components/investment-shell';
import { TransactionHistoryDetail } from '../components/transaction-history-detail';
import { TransactionHistoryFilters } from '../components/transaction-history-filters';
import { TransactionHistoryList } from '../components/transaction-history-list';
import { TransactionHistoryStatusScreen } from '../components/transaction-history-status-screen';

export type TransactionHistoryInitialState =
  | {
      kind: 'ready';
      data: TransactionHistoryWorkspaceData;
    }
  | {
      kind: 'inactive_account';
      sessionUser: AuthSessionUser;
      message: string;
      actionHref: string;
      actionLabel: string;
    }
  | {
      kind: 'forbidden';
      sessionUser: AuthSessionUser;
      message: string;
      reasonDetail?: string;
      actionHref: string;
      actionLabel: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: AuthSessionUser;
      message: string;
    };

interface TransactionHistoryViewProps {
  initialState: TransactionHistoryInitialState;
}

const DEFAULT_FILTERS: TransactionHistoryFilterParams = {
  recordType: 'ALL',
  status: 'ALL',
  dateRange: 'ALL',
  startDate: null,
  endDate: null,
  query: null,
  page: 1,
  pageSize: TRANSACTION_HISTORY_DEFAULT_PAGE_SIZE,
};

export function TransactionHistoryView({
  initialState,
}: TransactionHistoryViewProps) {
  const router = useRouter();

  const sessionUser =
    initialState.kind === 'ready'
      ? initialState.data.sessionUser
      : initialState.sessionUser;

  const [workspace, setWorkspace] =
    React.useState<TransactionHistoryWorkspaceData | null>(
      initialState.kind === 'ready' ? initialState.data : null
    );
  const [selectedRecord, setSelectedRecord] =
    React.useState<TransactionHistoryRecord | null>(
      initialState.kind === 'ready' ? initialState.data.selectedRecord : null
    );
  const [isMobileDetailOpen, setIsMobileDetailOpen] = React.useState(false);
  const [isDesktopDetailVisible, setIsDesktopDetailVisible] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [isSimulating, setIsSimulating] = React.useState(false);
  const [syncError, setSyncError] = React.useState<string | null>(null);
  const [noticeBanner, setNoticeBanner] = React.useState<string | null>(null);

  if (initialState.kind !== 'ready') {
    return (
      <InvestmentShell user={sessionUser} activeNav="riwayat">
        <TransactionHistoryStatusScreen
          variant={initialState.kind}
          message={initialState.message}
          reasonDetail={
            initialState.kind === 'forbidden'
              ? initialState.reasonDetail
              : undefined
          }
          actionHref={
            initialState.kind !== 'load_failed'
              ? initialState.actionHref
              : undefined
          }
          actionLabel={
            initialState.kind !== 'load_failed'
              ? initialState.actionLabel
              : undefined
          }
          onRetry={
            initialState.kind === 'load_failed'
              ? () => router.refresh()
              : undefined
          }
        />
      </InvestmentShell>
    );
  }

  const data = workspace ?? initialState.data;
  const activeFilters = data.filters;

  const fetchWithFilters = async (
    nextFilters: TransactionHistoryFilterParams,
    keepSelectedId?: string | null
  ) => {
    setIsRefreshing(true);
    setSyncError(null);

    try {
      const res = await loadTransactionHistoryAction({
        ...nextFilters,
        selectedId: keepSelectedId ?? selectedRecord?.id ?? null,
      });

      if (!res.ok) {
        if (res.code === 'UNAUTHENTICATED') {
          router.push(`${LOGIN_PATH}?reason=session_expired`);
          return;
        }
        // EF-01: Tetap tampilkan data terakhir yang tersimpan + banner peringatan
        const lastTime = formatHistoryDateTime(data.lastUpdatedAt);
        setSyncError(`${C.ef01BannerPrefix} ${lastTime}.`);
        return;
      }

      setWorkspace(res.data);
      setSelectedRecord(res.data.selectedRecord);
    } catch {
      const lastTime = formatHistoryDateTime(data.lastUpdatedAt);
      setSyncError(`${C.ef01BannerPrefix} ${lastTime}.`);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleFilterChange = (partial: Partial<TransactionHistoryFilterParams>) => {
    const merged: TransactionHistoryFilterParams = {
      ...activeFilters,
      ...partial,
    };
    void fetchWithFilters(merged, null);
  };

  const handleResetFilters = () => {
    void fetchWithFilters(DEFAULT_FILTERS, null);
  };

  const handleRefresh = () => {
    setNoticeBanner(null);
    void fetchWithFilters(activeFilters, selectedRecord?.id ?? null);
  };

  const handleSelectRecord = async (record: TransactionHistoryRecord) => {
    setSelectedRecord(record);
    setIsDesktopDetailVisible(true);
    setIsMobileDetailOpen(true);
    setSyncError(null);

    // Pemeriksaan ulang kepemilikan & pembaruan detail dari server (uf19 3.2)
    try {
      const res = await loadTransactionDetailAction(record.id);
      if (!res.ok) {
        if (res.code === 'UNAUTHENTICATED') {
          router.push(`${LOGIN_PATH}?reason=session_expired`);
          return;
        }
        if (res.code === 'FORBIDDEN_NOT_OWNER') {
          setSyncError(C.af07Message);
          setSelectedRecord(null);
          setIsMobileDetailOpen(false);
          return;
        }
        return;
      }
      setSelectedRecord(res.record);
    } catch {
      // Tetap tampilkan snapshot record yang dipilih bila jaringan terganggu sementara
    }
  };

  const handleSimulateSandbox = async () => {
    setIsSimulating(true);
    setSyncError(null);
    setNoticeBanner(null);

    try {
      const res = await simulateSandboxTransactionsAction({
        ...DEFAULT_FILTERS,
      });
      if (!res.ok) {
        if (res.code === 'UNAUTHENTICATED') {
          router.push(`${LOGIN_PATH}?reason=session_expired`);
          return;
        }
        setSyncError(res.message);
        return;
      }

      setWorkspace(res.data);
      setSelectedRecord(res.data.selectedRecord);
      setIsDesktopDetailVisible(true);
      setNoticeBanner(res.message);
    } catch {
      setSyncError('Simulasi transaksi sandbox gagal dijalankan. Silakan coba lagi.');
    } finally {
      setIsSimulating(false);
    }
  };

  const isBusy = isRefreshing || isSimulating;

  return (
    <InvestmentShell user={data.sessionUser} activeNav="riwayat">
      {/* Breadcrumb & Header */}
      <div className="mb-4">
        <p className="text-xs font-medium text-orca-ink-muted">
          <Link
            href={ORCA_STREAM_PATH}
            className="hover:text-orca-secondary hover:underline"
          >
            Orca Stream
          </Link>
          <span className="mx-1.5">/</span>
          <span className="font-semibold text-orca-ink-heading">
            {C.pageTitle}
          </span>
        </p>

        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-orca-ink-heading lg:text-[28px]">
              {C.pageTitle}
            </h1>
            <p className="mt-1 text-sm text-orca-ink-muted">
              Diperbarui terakhir:{' '}
              <b className="font-semibold text-orca-ink-body tabular-nums">
                {formatHistoryDateTime(data.lastUpdatedAt)}
              </b>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {data.canSimulateSandbox && (
              <Button
                type="button"
                variant="outline"
                disabled={isBusy}
                isLoading={isSimulating}
                loadingText={C.sandboxRunningLabel}
                onClick={handleSimulateSandbox}
                leftIcon={
                  <FlaskConical className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                }
              >
                {C.sandboxTriggerLabel}
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
              disabled={isBusy}
              isLoading={isRefreshing}
              loadingText={C.refreshingButton}
              onClick={handleRefresh}
              leftIcon={
                <RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              }
            >
              {C.refreshButton}
            </Button>
          </div>
        </div>
      </div>

      {/* Banner Read-Only (wf19 & mo19) */}
      <div
        role="note"
        className="mb-4 flex items-center gap-3 rounded-orca-btn border border-orca-status-info bg-orca-status-info-bg px-4 py-3 text-sm text-orca-ink-body"
      >
        <Info
          className="h-5 w-5 shrink-0 text-orca-status-info"
          strokeWidth={2}
          aria-hidden="true"
        />
        <p>{C.readOnlyNotice}</p>
      </div>

      {/* Notifikasi Sukses Simulasi Sandbox */}
      {noticeBanner && (
        <div
          role="status"
          className="mb-4 flex items-center gap-3 rounded-orca-btn border border-orca-status-success bg-orca-status-success-bg px-4 py-3 text-sm text-orca-ink-body"
        >
          <CheckCircle2
            className="h-5 w-5 shrink-0 text-orca-status-success"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{noticeBanner}</p>
        </div>
      )}

      {/* Banner Error Sinkronisasi EF-01 (data terakhir tetap tampil) */}
      {(syncError || data.syncWarningMessage) && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg px-4 py-3 text-sm text-orca-ink-body"
        >
          <div className="flex items-center gap-3">
            <AlertCircle
              className="h-5 w-5 shrink-0 text-orca-status-error"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p>{syncError ?? data.syncWarningMessage}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            disabled={isBusy}
            onClick={handleRefresh}
            className="text-orca-secondary underline"
          >
            {C.retryButton}
          </Button>
        </div>
      )}

      {/* AF-02: Empty State Informatif bila pengguna belum memiliki riwayat sama sekali */}
      {!data.hasAnyHistory ? (
        <Card className="p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-orca-surface-muted text-orca-secondary">
            <Receipt className="h-8 w-8" strokeWidth={2} aria-hidden="true" />
          </div>
          <h2 className="font-heading text-xl font-bold text-orca-ink-heading">
            {C.emptyTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-orca-ink-body">
            {C.emptyDescription}
          </p>

          {data.canSimulateSandbox && (
            <div className="mx-auto mt-5 max-w-lg rounded-orca-input border border-orca-border-subtle bg-orca-surface-canvas p-4 text-left text-xs text-orca-ink-body">
              <p className="font-semibold text-orca-ink-heading">
                {C.sandboxBannerTitle}
              </p>
              <p className="mt-1">{C.sandboxBannerDescription}</p>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {data.canSimulateSandbox && (
              <Button
                type="button"
                variant="primary"
                disabled={isBusy}
                isLoading={isSimulating}
                loadingText={C.sandboxRunningLabel}
                onClick={handleSimulateSandbox}
                leftIcon={
                  <FlaskConical className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                }
              >
                {C.sandboxTriggerLabel}
              </Button>
            )}
            <Link
              href={ORCA_STREAM_PATH}
              className="inline-flex min-h-[48px] items-center justify-center rounded-orca-btn border-[1.5px] border-orca-border bg-white px-6 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              {C.emptyCtaLabel}
            </Link>
          </div>
        </Card>
      ) : (
        <div>
          {/* Ringkasan Cepat Jumlah per Status (klik cepat untuk memfilter) */}
          <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {(
              [
                {
                  key: 'ALL',
                  label: 'Semua',
                  count: data.summaryCounts.total,
                },
                {
                  key: 'PENDING_PAYROLL',
                  label: 'Menunggu Payroll',
                  count: data.summaryCounts.pendingPayroll,
                },
                {
                  key: 'PROCESSING',
                  label: 'Diproses',
                  count: data.summaryCounts.processing,
                },
                {
                  key: 'DELAYED',
                  label: 'Tertunda',
                  count: data.summaryCounts.delayed,
                },
                {
                  key: 'CONFIRMED',
                  label: 'Terkonfirmasi',
                  count: data.summaryCounts.confirmed,
                },
                {
                  key: 'FAILED',
                  label: 'Gagal',
                  count: data.summaryCounts.failed,
                },
              ] as const
            ).map((chip) => {
              const active = activeFilters.status === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    handleFilterChange({
                      status: chip.key,
                      page: 1,
                    })
                  }
                  className={`flex min-h-[56px] flex-col justify-between rounded-orca-input border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:opacity-60 ${
                    active
                      ? 'border-orca-accent bg-white ring-2 ring-orca-accent/25'
                      : 'border-orca-border-subtle bg-white hover:border-orca-secondary'
                  }`}
                >
                  <span className="text-[11px] font-semibold text-orca-ink-muted">
                    {chip.label}
                  </span>
                  <span className="mt-1 font-heading text-lg font-bold text-orca-ink-heading tabular-nums">
                    {chip.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Bagian Daftar Riwayat (tersembunyi di mobile saat detail dibuka sesuai wf19) */}
          <section
            aria-label="Daftar riwayat instruksi dan transaksi"
            className={`${
              isMobileDetailOpen ? 'hidden lg:block' : 'block'
            } overflow-hidden rounded-orca-card border border-orca-border-subtle bg-white shadow-orca-card`}
          >
            <TransactionHistoryFilters
              filters={activeFilters}
              isBusy={isBusy}
              onChange={handleFilterChange}
              onReset={handleResetFilters}
            />

            <TransactionHistoryList
              items={data.items}
              selectedId={selectedRecord?.id ?? null}
              totalFilteredCount={data.totalFilteredCount}
              page={activeFilters.page}
              totalPages={data.totalPages}
              isBusy={isBusy}
              onSelect={handleSelectRecord}
              onPageChange={(nextPage) => handleFilterChange({ page: nextPage })}
              onResetFilters={handleResetFilters}
            />
          </section>

          {/* Bagian Detail Riwayat */}
          {selectedRecord && (
            <div
              className={`${isMobileDetailOpen ? 'block' : 'hidden'} ${
                isDesktopDetailVisible ? 'lg:block' : 'lg:hidden'
              }`}
            >
              <TransactionHistoryDetail
                record={selectedRecord}
                onCloseMobile={() => setIsMobileDetailOpen(false)}
                onCloseDesktop={() => setIsDesktopDetailVisible(false)}
              />
            </div>
          )}
        </div>
      )}
    </InvestmentShell>
  );
}
