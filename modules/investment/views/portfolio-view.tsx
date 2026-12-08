'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Info,
  Receipt,
  RefreshCw,
} from 'lucide-react';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { Button } from '@/shared/components/ui';
import { refreshPortfolioSummaryAction } from '../actions/portfolio-action';
import {
  formatPortfolioDateTime,
  PORTFOLIO_COPY as C,
} from '../constants/portfolio';
import { TRANSACTION_HISTORY_PATH } from '../constants/transaction-history';
import type { PortfolioWorkspaceData } from '../types/portfolio';
import { InvestmentShell } from '../components/investment-shell';
import { PortfolioAllocationCard } from '../components/portfolio-allocation-card';
import { PortfolioHoldingsCard } from '../components/portfolio-holdings-card';
import {
  PortfolioStatusScreen,
  type PortfolioStatusScreenVariant,
} from '../components/portfolio-status-screen';
import { PortfolioSummaryCard } from '../components/portfolio-summary-card';

export type PortfolioInitialState =
  | {
      kind: 'ready';
      data: PortfolioWorkspaceData;
    }
  | {
      kind: Exclude<PortfolioStatusScreenVariant, 'empty'>;
      sessionUser: AuthSessionUser;
      message: string;
      reasonDetail?: string;
      actionHref?: string;
      actionLabel?: string;
    };

interface PortfolioViewProps {
  initialState: PortfolioInitialState;
}

function DisclaimerBanner() {
  return (
    <div
      role="note"
      className="flex items-start gap-3 rounded-xl border border-orca-status-info bg-orca-status-info-bg p-4 text-sm text-orca-ink-body"
    >
      <Info
        className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
        strokeWidth={2}
        aria-hidden="true"
      />
      <p>{C.disclaimerText}</p>
    </div>
  );
}

export function PortfolioView({ initialState }: PortfolioViewProps) {
  const router = useRouter();

  const sessionUser =
    initialState.kind === 'ready'
      ? initialState.data.sessionUser
      : initialState.sessionUser;

  const [workspace, setWorkspace] = React.useState<PortfolioWorkspaceData | null>(
    initialState.kind === 'ready' ? initialState.data : null
  );
  const [errorState, setErrorState] = React.useState<{
    variant: Exclude<PortfolioStatusScreenVariant, 'empty'>;
    message: string;
    reasonDetail?: string;
    actionHref?: string;
    actionLabel?: string;
  } | null>(
    initialState.kind !== 'ready'
      ? {
          variant: initialState.kind,
          message: initialState.message,
          reasonDetail: initialState.reasonDetail,
          actionHref: initialState.actionHref,
          actionLabel: initialState.actionLabel,
        }
      : null
  );
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [refreshError, setRefreshError] = React.useState<string | null>(null);
  const [successToast, setSuccessToast] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!successToast) return;
    const timer = window.setTimeout(() => setSuccessToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [successToast]);

  async function handleRefresh() {
    setIsRefreshing(true);
    setRefreshError(null);

    try {
      const result = await refreshPortfolioSummaryAction({ forceSync: true });
      if (!result.ok) {
        if (result.code === 'UNAUTHENTICATED') {
          router.push(`${LOGIN_PATH}?reason=session_expired`);
          return;
        }
        if (workspace) {
          setRefreshError(result.message);
        } else {
          setErrorState({
            variant:
              result.code === 'ROLE_NOT_ALLOWED'
                ? 'forbidden'
                : result.code === 'ACCESS_NOT_VALIDATED'
                  ? 'access_not_validated'
                  : result.code === 'INACTIVE_ACCOUNT'
                    ? 'inactive_account'
                    : result.code === 'OWNER_MISMATCH'
                      ? 'owner_mismatch'
                      : result.code === 'STALE_EXPIRED'
                        ? 'stale_expired'
                        : 'unavailable',
            message: result.message,
            reasonDetail: result.reasonDetail,
            actionHref: result.actionHref,
            actionLabel: result.actionLabel,
          });
        }
        return;
      }

      setWorkspace(result.data);
      setErrorState(null);

      if (result.data.availabilityStatus === 'AVAILABLE') {
        const asOfText = result.data.sourceAsOf
          ? formatPortfolioDateTime(result.data.sourceAsOf)
          : formatPortfolioDateTime(result.data.receivedAt);
        setSuccessToast(
          `Portofolio berhasil dimuat. Data per ${asOfText} dari ${result.data.sourceLabel}.`
        );
      } else {
        setSuccessToast('Status portofolio Anda telah diperbarui.');
      }
    } catch {
      setRefreshError(C.af04Message);
    } finally {
      setIsRefreshing(false);
    }
  }

  const isEmpty = workspace?.availabilityStatus === 'EMPTY';
  const showPortfolioCards = Boolean(workspace && !isEmpty && !errorState);

  return (
    <InvestmentShell user={sessionUser} activeNav="portofolio">
      <div className="space-y-4 lg:space-y-6">
        {/* Toast sukses (selaras mo20) */}
        {successToast && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-start gap-3 rounded-xl border border-orca-status-success bg-orca-status-success-bg p-4 text-sm text-orca-ink-heading shadow-orca-card"
          >
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-success"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p className="flex-1">{successToast}</p>
          </div>
        )}

        {/* Breadcrumb Desktop & Judul Halaman */}
        <div>
          <p className="hidden text-sm text-orca-ink-muted lg:block">
            {C.breadcrumbParent}{' '}
            <span className="mx-1" aria-hidden="true">
              /
            </span>{' '}
            <span className="font-semibold text-orca-ink-heading">
              {C.breadcrumbCurrent}
            </span>
          </p>
          <h1 className="mt-1 font-heading text-2xl font-bold leading-8 tracking-tight text-orca-ink-heading lg:text-[28px] lg:leading-9">
            {C.pageTitle}
          </h1>

          {/* Tombol Muat Ulang untuk Mobile (sesuai wf20 & mo20) */}
          {showPortfolioCards && (
            <div className="mt-3 lg:hidden">
              <Button
                type="button"
                variant="secondary"
                isLoading={isRefreshing}
                loadingText={C.refreshingButton}
                leftIcon={<RefreshCw className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
                onClick={handleRefresh}
              >
                {C.refreshButton}
              </Button>
            </div>
          )}
        </div>

        {/* Disclaimer Informasional Desktop (di atas kartu sesuai wf20 & mo20) */}
        {showPortfolioCards && (
          <div className="hidden lg:block">
            <DisclaimerBanner />
          </div>
        )}

        {/* Banner Peringatan Data Lama / Gagal Muat Ulang */}
        {(workspace?.statusBanner || refreshError) && showPortfolioCards && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-orca-status-warning bg-orca-status-warning-bg p-4 text-sm text-orca-ink-body"
          >
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-warning"
              strokeWidth={2}
              aria-hidden="true"
            />
            <div className="flex-1">
              <p>{refreshError ?? workspace?.statusBanner?.message}</p>
              {(refreshError || workspace?.statusBanner?.allowRetry) && (
                <button
                  type="button"
                  disabled={isRefreshing}
                  onClick={handleRefresh}
                  className="-mb-2 mt-1 inline-flex min-h-[48px] items-center rounded font-semibold text-orca-secondary underline underline-offset-4 transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {C.retryButton}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Layar Status Penuh (Error / Akses Ditolak / Tidak Tersedia) */}
        {errorState && (
          <PortfolioStatusScreen
            variant={errorState.variant}
            message={errorState.message}
            reasonDetail={errorState.reasonDetail}
            actionHref={errorState.actionHref}
            actionLabel={errorState.actionLabel}
            isRetrying={isRefreshing}
            onRetry={handleRefresh}
          />
        )}

        {/* Layar Empty State (AF-03) */}
        {!errorState && isEmpty && workspace && (
          <PortfolioStatusScreen
            variant="empty"
            pendingTransactionCount={workspace.pendingTransactionCount}
            isEmployee={workspace.sessionUser.accountType === 'employee'}
            hasActiveInstruction={workspace.hasActiveInstruction}
          />
        )}

        {/* Konten Utama Ringkasan Portofolio (wf20 & mo20) */}
        {showPortfolioCards && workspace && (
          <div className="space-y-4 lg:space-y-6">
            <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2 lg:gap-6">
              <PortfolioSummaryCard
                data={workspace}
                isRefreshing={isRefreshing}
                onRefresh={handleRefresh}
              />
              <PortfolioAllocationCard
                allocations={workspace.allocations}
                sourceLabel={workspace.sourceLabel}
              />
            </div>

            <PortfolioHoldingsCard holdings={workspace.holdings} />

            {/* CTA Menuju Penjualan Kembali PB-34 & Riwayat Transaksi PB-19 */}
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href="/portofolio/penjualan-kembali"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 lg:w-auto"
              >
                <Banknote className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                <span>Jual Kembali (Redemption)</span>
              </Link>
              <Link
                href={TRANSACTION_HISTORY_PATH}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 py-3 text-base font-semibold text-orca-primary transition-colors hover:border-orca-secondary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 lg:w-auto"
              >
                <Receipt className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                <span>{C.viewHistoryCta}</span>
              </Link>
            </div>

            {/* Disclaimer Informasional Mobile (di bawah halaman sesuai wf20 & mo20) */}
            <div className="lg:hidden">
              <DisclaimerBanner />
            </div>
          </div>
        )}
      </div>
    </InvestmentShell>
  );
}
