'use client';

import * as React from 'react';
import { ArrowLeft, ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Heading3 } from '@/shared/components/ui/typography';
import { cn } from '@/shared/lib/utils';
import { loadActivityLogsAction } from '../actions/security-action';
import {
  ACTIVITY_PERIOD_OPTIONS,
  ACTIVITY_TABS,
  ACTIVITY_TYPE_OPTIONS,
  SECURITY_COPY as M,
} from '../constants/security';
import type { AccountType } from '../types/register';
import type {
  ActivityLogItem,
  ActivityLogPage,
  ActivityLogQueryState,
  ActivityOutcome,
  ActivityPeriodValue,
  ActivityTab,
  ActivityTypeFilter,
} from '../types/security';
import { FormAlert } from './form-alert';
import { SecurityStatusScreen } from './security-status-screen';

interface ActivityAuditPanelProps {
  initialData: ActivityLogPage;
  accountType: AccountType;
  onSessionExpired: (message?: string) => void;
  /** Bila berubah, memuat ulang catatan aktivitas terkini (mis. setelah ubah sandi/privasi). */
  refreshKey?: number;
  /** Menyembunyikan tab Audit Sistem saat dipakai sebagai pratinjau ringkas. */
  hideSystemTab?: boolean;
}

function formatWibShort(iso: string): string {
  try {
    const formatted = new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Jakarta',
    }).format(new Date(iso));
    return `${formatted} WIB`;
  } catch {
    return iso;
  }
}

function outcomeBadgeMeta(outcome: ActivityOutcome): {
  label: string;
  variant: 'success' | 'error' | 'warning';
} {
  switch (outcome) {
    case 'DENIED':
      return { label: M.resultDenied, variant: 'error' };
    case 'FAILED':
      return { label: M.resultFailed, variant: 'warning' };
    default:
      return { label: M.resultSuccess, variant: 'success' };
  }
}

/**
 * Panel riwayat aktivitas & audit sistem sesuai wf25 & mo25:
 * - Tab "Aktivitas Saya" & "Audit Sistem 🔒"
 * - Filter Jenis Aktivitas & Periode (min-h-[48px])
 * - Tabel desktop / kartu mobile, indikator data tersamarkan (AF-06),
 *   peringatan cakupan parsial (AF-05), akses dibatasi (AF-02), & paginasi.
 */
export function ActivityAuditPanel({
  initialData,
  accountType,
  onSessionExpired,
  refreshKey = 0,
  hideSystemTab = false,
}: ActivityAuditPanelProps) {
  const [data, setData] = React.useState<ActivityLogPage>(initialData);
  const [query, setQuery] = React.useState<ActivityLogQueryState>(initialData.query);
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [forbiddenMessage, setForbiddenMessage] = React.useState<string | null>(null);

  const fetchLogs = React.useCallback(
    async (nextQuery: ActivityLogQueryState) => {
      setIsLoading(true);
      setErrorMessage(null);
      setForbiddenMessage(null);
      setQuery(nextQuery);

      try {
        const res = await loadActivityLogsAction(nextQuery);
        if (!res.ok) {
          if (res.code === 'UNAUTHENTICATED') {
            onSessionExpired(res.message);
            return;
          }
          if (res.code === 'FORBIDDEN') {
            setForbiddenMessage(res.message);
            return;
          }
          setErrorMessage(res.message);
          return;
        }

        setData(res.data);
        setQuery(res.data.query);
      } catch {
        setErrorMessage(M.loadFailed);
      } finally {
        setIsLoading(false);
      }
    },
    [onSessionExpired]
  );

  // Sinkronisasi saat refreshKey naik (misal setelah ubah kata sandi atau preferensi privasi).
  const initialRefreshRef = React.useRef(refreshKey);
  React.useEffect(() => {
    if (refreshKey !== initialRefreshRef.current) {
      initialRefreshRef.current = refreshKey;
      void fetchLogs({ ...query, page: 1 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const handleTabChange = (tab: ActivityTab) => {
    if (tab === query.tab && !forbiddenMessage) return;
    void fetchLogs({ ...query, tab, page: 1 });
  };

  const handleTypeChange = (type: ActivityTypeFilter) => {
    void fetchLogs({ ...query, type, page: 1 });
  };

  const handlePeriodChange = (period: ActivityPeriodValue) => {
    void fetchLogs({ ...query, period, page: 1 });
  };

  const handlePageChange = (page: number) => {
    void fetchLogs({ ...query, page });
  };

  const handleResetFilters = () => {
    void fetchLogs({ ...query, type: 'all', period: '30', page: 1 });
  };

  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));
  const startIndex = data.total === 0 ? 0 : (query.page - 1) * data.pageSize + 1;
  const endIndex = Math.min(data.total, query.page * data.pageSize);

  return (
    <div className="space-y-4">
      {/* Segmented Tabs (Aktivitas Saya | Audit Sistem 🔒) */}
      {!hideSystemTab && (
        <div
          role="tablist"
          aria-label="Cakupan catatan aktivitas"
          className="grid grid-cols-2 gap-1 rounded-orca-input bg-orca-surface-muted p-1 lg:max-w-[420px]"
        >
          {ACTIVITY_TABS.map((tab) => {
            const active = query.tab === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={isLoading}
                onClick={() => handleTabChange(tab.value)}
                className={cn(
                  'flex min-h-[48px] items-center justify-center gap-2 rounded-orca-input text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed',
                  active
                    ? 'border-2 border-orca-accent bg-white text-orca-primary shadow-sm'
                    : 'text-orca-ink-muted hover:text-orca-ink-heading'
                )}
              >
                <span>{tab.label}</span>
                {tab.value === 'audit' && (
                  <Lock className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Layar AF-02 bila tab Audit Sistem ditolak oleh server */}
      {forbiddenMessage ? (
        <SecurityStatusScreen
          kind="forbidden"
          accountType={accountType}
          message={forbiddenMessage}
          onBackToOwnActivity={() => handleTabChange('me')}
        />
      ) : (
        <>
          {/* Banner info privasi & read-only */}
          <FormAlert tone="info" title={M.infoBanner} />

          {/* Banner AF-05: sebagian catatan di luar kewenangan */}
          {data.partiallyFiltered && <FormAlert tone="warning" title={M.partialScope} />}

          {/* Banner error muat data + tombol Coba Lagi */}
          {errorMessage && (
            <FormAlert
              tone="error"
              title={errorMessage}
              action={
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => void fetchLogs(query)}
                  disabled={isLoading}
                  className="mt-3 min-h-[48px] px-4"
                >
                  {M.retryButton}
                </Button>
              }
            />
          )}

          {/* Filter Jenis Aktivitas & Periode */}
          <Card className="grid gap-4 p-4 sm:p-6 md:grid-cols-2">
            <div>
              <label
                htmlFor="activity-filter-type"
                className="mb-2 block text-sm font-semibold text-orca-ink-heading"
              >
                {M.typeLabel}
              </label>
              <select
                id="activity-filter-type"
                value={query.type}
                disabled={isLoading}
                onChange={(e) => handleTypeChange(e.target.value as ActivityTypeFilter)}
                className="min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-4 text-sm text-orca-ink-heading transition-all focus:border-orca-accent focus:outline-none focus:ring-4 focus:ring-orca-accent/25 disabled:cursor-not-allowed disabled:bg-orca-surface-muted disabled:text-orca-ink-muted"
              >
                {ACTIVITY_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="activity-filter-period"
                className="mb-2 block text-sm font-semibold text-orca-ink-heading"
              >
                {M.periodLabel}
              </label>
              <select
                id="activity-filter-period"
                value={query.period}
                disabled={isLoading}
                onChange={(e) => handlePeriodChange(e.target.value as ActivityPeriodValue)}
                className="min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-4 text-sm text-orca-ink-heading transition-all focus:border-orca-accent focus:outline-none focus:ring-4 focus:ring-orca-accent/25 disabled:cursor-not-allowed disabled:bg-orca-surface-muted disabled:text-orca-ink-muted"
              >
                {ACTIVITY_PERIOD_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </Card>

          {/* Daftar / Tabel Catatan Aktivitas */}
          <Card className="p-4 sm:p-6">
            {isLoading ? (
              <div aria-busy="true" aria-live="polite">
                <p className="mb-3 text-sm text-orca-ink-muted">{M.loading}</p>
                <div className="space-y-3">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className="h-14 animate-pulse rounded-orca-input bg-orca-border-subtle"
                    />
                  ))}
                </div>
              </div>
            ) : data.items.length === 0 ? (
              <div className="py-10 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orca-surface-muted">
                  <ShieldCheck
                    className="h-6 w-6 text-orca-ink-muted"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </div>
                <Heading3 className="mt-4">{M.emptyTitle}</Heading3>
                <p className="mx-auto mt-1 mb-5 max-w-md text-sm text-orca-ink-body">
                  {M.emptyMessage}
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleResetFilters}
                  className="mx-auto"
                >
                  {M.emptyAction}
                </Button>
              </div>
            ) : (
              <>
                {/* Header kolom desktop */}
                <div className="hidden grid-cols-[180px_1fr_180px_110px] gap-x-4 border-b border-orca-border pb-2.5 text-xs font-semibold text-orca-ink-muted lg:grid">
                  <span>{M.colTime}</span>
                  <span>{M.colType}</span>
                  <span>{M.colObject}</span>
                  <span>{M.colResult}</span>
                </div>

                {/* Baris catatan */}
                <div className="divide-y divide-orca-border-subtle">
                  {data.items.map((item: ActivityLogItem) => {
                    const badgeMeta = outcomeBadgeMeta(item.outcome);
                    return (
                      <div
                        key={item.id}
                        className="relative grid items-start gap-x-4 gap-y-1 py-4 text-sm lg:grid-cols-[180px_1fr_180px_110px]"
                      >
                        <span className="order-2 text-xs text-orca-ink-muted tabular-nums lg:order-none lg:text-sm">
                          {formatWibShort(item.occurredAt)}
                        </span>

                        <div className="order-1 pr-28 lg:order-none lg:pr-0">
                          <p className="font-semibold text-orca-ink-heading">{item.label}</p>
                          {item.summary && (
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-orca-ink-muted">
                              {item.isMasked && (
                                <Lock
                                  className="h-3.5 w-3.5 shrink-0"
                                  strokeWidth={2}
                                  aria-hidden="true"
                                />
                              )}
                              <span>
                                {item.isMasked ? `${item.summary} ••••` : item.summary}
                              </span>
                            </p>
                          )}
                          {item.actorLabel && (
                            <p className="mt-0.5 text-xs text-orca-ink-muted">
                              {M.actorPrefix} {item.actorLabel}
                            </p>
                          )}
                        </div>

                        <span className="order-3 text-orca-ink-body lg:order-none">
                          <span className="text-xs text-orca-ink-muted lg:hidden">Objek: </span>
                          {item.objectLabel}
                        </span>

                        <div className="absolute right-0 top-4 order-1 lg:static">
                          <Badge variant={badgeMeta.variant} size="sm">
                            {badgeMeta.label}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Catatan penyamaran AF-06 */}
                {data.hasMasked && (
                  <p className="mt-3 flex items-center gap-2 text-xs text-orca-ink-muted">
                    <Lock className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>{M.maskedNote}</span>
                  </p>
                )}

                {/* Footer paginasi */}
                <div className="mt-4 flex flex-col gap-3 border-t border-orca-border-subtle pt-4 lg:flex-row lg:items-center lg:justify-between">
                  <span className="text-xs text-orca-ink-muted tabular-nums">
                    {M.showingPrefix} {startIndex}–{endIndex} dari {data.total} catatan
                  </span>
                  <div className="flex gap-3">
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={query.page <= 1 || isLoading}
                      onClick={() => handlePageChange(query.page - 1)}
                      leftIcon={<ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />}
                      className="flex-1 lg:flex-none"
                    >
                      {M.prevButton}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={query.page >= totalPages || isLoading}
                      onClick={() => handlePageChange(query.page + 1)}
                      rightIcon={
                        <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                      }
                      className="flex-1 lg:flex-none"
                    >
                      {M.nextButton}
                    </Button>
                  </div>
                </div>
              </>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
