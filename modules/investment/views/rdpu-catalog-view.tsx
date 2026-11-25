'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowUpRight, FileCheck, X } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { loadRdpuCatalogAction } from '../actions/rdpu-catalog-action';
import { InvestmentShell } from '../components/investment-shell';
import { RdpuFilterBar } from '../components/rdpu-filter-bar';
import { RdpuProductCard } from '../components/rdpu-product-card';
import { RdpuProductDetailPanel } from '../components/rdpu-product-detail-panel';
import { RdpuRiskEducationSection } from '../components/rdpu-risk-education-section';
import {
  RdpuAlertBanner,
  RdpuCatalogStatusCard,
  RdpuNeutralDisclaimer,
} from '../components/rdpu-status-banner';
import {
  RdpuCatalogSkeleton,
  RdpuEmptyState,
  RdpuStatusScreen,
  type RdpuStatusScreenKind,
} from '../components/rdpu-status-screen';
import { PROGRAM_CONSENT_PATH } from '../constants/program-consent';
import {
  formatWibDateTime,
  INVESTMENT_CATALOG_PATH,
  RDPU_COPY as C,
} from '../constants/rdpu-catalog';
import type {
  AppliedRdpuCatalogFilter,
  RdpuCatalogData,
  RdpuCatalogInitialState,
  RdpuProductSummary,
} from '../types/rdpu-catalog';

interface RdpuCatalogViewProps {
  initialState: RdpuCatalogInitialState;
}

const DEFAULT_FILTER: AppliedRdpuCatalogFilter = {
  search: '',
  partnerCode: '',
  maxMinInvestment: null,
  sortBy: 'default',
};

/**
 * Tampilan utama Katalog Produk RDPU (PB-15) sesuai wf15 & mo15:
 * - Filter & pencarian tervalidasi server (Server Action)
 * - Kartu produk katalog, modal pratinjau cepat, dan navigasi ke halaman detail /produk/[slug]
 * - Edukasi profil risiko & disclaimer netralitas AC-4
 * - Penanganan lengkap AF-01..AF-08 & EF-01
 */
export function RdpuCatalogView({ initialState }: RdpuCatalogViewProps) {
  const [data, setData] = React.useState<RdpuCatalogData | null>(
    initialState.kind === 'ready' ? initialState.data : null
  );
  const [filter, setFilter] = React.useState<AppliedRdpuCatalogFilter>(
    initialState.kind === 'ready' ? initialState.data.appliedFilter : DEFAULT_FILTER
  );
  const [statusScreen, setStatusScreen] = React.useState<
    'none' | 'loading' | RdpuStatusScreenKind
  >(() => {
    if (initialState.kind === 'ready') return 'none';
    if (initialState.kind === 'no_access') return 'no_access';
    return 'load_failed';
  });
  const [statusMessage, setStatusMessage] = React.useState<string | undefined>(() =>
    initialState.kind === 'ready' ? undefined : initialState.message
  );
  const [noAccessAction, setNoAccessAction] = React.useState<{
    href: string;
    label: string;
  } | null>(() =>
    initialState.kind === 'no_access'
      ? { href: initialState.actionHref, label: initialState.actionLabel }
      : null
  );

  const [isFiltering, setIsFiltering] = React.useState(false);
  const [filterError, setFilterError] = React.useState<string | null>(null);
  const [selectedProductId, setSelectedProductId] = React.useState<string | null>(null);
  const [previewProduct, setPreviewProduct] = React.useState<RdpuProductSummary | null>(null);

  const requestSeqRef = React.useRef(0);
  const debounceTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const shellUser =
    data?.user ?? (initialState.kind === 'ready' ? initialState.data.user : initialState.sessionUser);

  const runServerFetch = React.useCallback(
    async (nextFilter: AppliedRdpuCatalogFilter, fullPageLoading = false) => {
      const seq = ++requestSeqRef.current;
      if (fullPageLoading) {
        setStatusScreen('loading');
      } else {
        setIsFiltering(true);
      }
      setFilterError(null);

      try {
        const result = await loadRdpuCatalogAction(nextFilter);
        if (seq !== requestSeqRef.current) return;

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

        if (result.code === 'NO_ACCESS') {
          setNoAccessAction(
            result.actionHref && result.actionLabel
              ? { href: result.actionHref, label: result.actionLabel }
              : null
          );
          setStatusScreen('no_access');
          setStatusMessage(result.message);
          return;
        }

        if (fullPageLoading || !data) {
          setStatusScreen('load_failed');
          setStatusMessage(result.message);
        } else {
          setFilterError(result.message);
        }
      } catch {
        if (seq !== requestSeqRef.current) return;
        if (fullPageLoading || !data) {
          setStatusScreen('load_failed');
          setStatusMessage(C.ef01Banner);
        } else {
          setFilterError(C.ef01Banner);
        }
      } finally {
        if (seq === requestSeqRef.current) {
          setIsFiltering(false);
        }
      }
    },
    [data]
  );

  React.useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    if (!previewProduct) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPreviewProduct(null);
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [previewProduct]);

  const handleFilterChange = (nextFilter: AppliedRdpuCatalogFilter) => {
    const isSearchChanged = nextFilter.search !== filter.search;
    setFilter(nextFilter);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (isSearchChanged) {
      debounceTimerRef.current = setTimeout(() => {
        void runServerFetch(nextFilter, false);
      }, 250);
    } else {
      void runServerFetch(nextFilter, false);
    }
  };

  const handleResetFilter = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setFilter(DEFAULT_FILTER);
    void runServerFetch(DEFAULT_FILTER, false);
  };

  const handleQuickPreview = (product: RdpuProductSummary) => {
    setSelectedProductId(product.id);
    setPreviewProduct(product);
  };

  const hasActiveFilter =
    filter.search.trim().length > 0 ||
    filter.partnerCode.length > 0 ||
    filter.maxMinInvestment !== null ||
    filter.sortBy !== 'default';

  const renderContent = () => {
    if (statusScreen === 'loading') {
      return <RdpuCatalogSkeleton />;
    }

    if (statusScreen !== 'none') {
      return (
        <RdpuStatusScreen
          kind={statusScreen}
          message={statusMessage}
          actionHref={noAccessAction?.href}
          actionLabel={noAccessAction?.label}
          isRetrying={isFiltering}
          onRetry={
            statusScreen === 'load_failed' ? () => void runServerFetch(filter, true) : undefined
          }
        />
      );
    }

    if (!data) {
      return (
        <RdpuStatusScreen
          kind="load_failed"
          message={C.ef01Banner}
          isRetrying={isFiltering}
          onRetry={() => void runServerFetch(filter, true)}
        />
      );
    }

    const staleMessage = data.hasStaleProducts
      ? `${C.af05BannerPrefix} ${formatWibDateTime(data.staleReferenceUpdatedAt ?? data.latestUpdatedAt)}.`
      : null;

    return (
      <div>
        <header>
          <h1 className="font-heading text-[24px] font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
            {C.pageTitle}
          </h1>
          <p className="mt-1 text-sm text-orca-ink-body">{C.pageSubtitle}</p>
          <p className="mt-1 text-xs font-medium text-orca-secondary">{C.mvpScopeNote}</p>
        </header>

        {/* Banner EF-01 saat gagal refresh filter */}
        {filterError && (
          <RdpuAlertBanner
            tone="error"
            message={filterError}
            isRetrying={isFiltering}
            onRetry={() => void runServerFetch(filter, false)}
          />
        )}

        {/* Banner AF-05 bila ada produk dengan pembaruan sumber gagal/stale */}
        {staleMessage && <RdpuAlertBanner tone="warning" message={staleMessage} />}

        {/* Banner AF-08 bila ada produk dari partner belum terverifikasi */}
        {data.hasUnverifiedPartnerProducts && (
          <RdpuAlertBanner tone="info" message={C.af08Banner} />
        )}

        {/* Status Data Katalog */}
        <RdpuCatalogStatusCard
          updatedAt={data.latestUpdatedAt}
          status={data.catalogSyncStatus}
          accountAccessNote={data.accountAccessNote}
        />

        {/* Kotak Disclaimer Netral (AC-4) */}
        <RdpuNeutralDisclaimer showBoundaryNote />

        {/* Filter & Pencarian Produk RDPU */}
        {data.totalAvailableCount > 0 && (
          <RdpuFilterBar
            filter={filter}
            partners={data.partners}
            displayedCount={data.products.length}
            totalCount={data.totalAvailableCount}
            isLoading={isFiltering}
            onChange={handleFilterChange}
            onReset={handleResetFilter}
          />
        )}

        {/* Daftar Produk RDPU */}
        <section aria-labelledby="rdpu-catalog-list-heading" className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2
              id="rdpu-catalog-list-heading"
              className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
            >
              {C.listHeading}
            </h2>
            {isFiltering && (
              <span className="text-xs font-medium text-orca-ink-muted">{C.loadingText}</span>
            )}
          </div>

          {data.products.length > 0 ? (
            <ul className="grid gap-4 sm:grid-cols-2">
              {data.products.map((product) => (
                <li key={product.id} className="h-full min-w-0">
                  <RdpuProductCard
                    product={product}
                    isSelected={selectedProductId === product.id}
                    onQuickPreview={handleQuickPreview}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <RdpuEmptyState
              isFiltered={hasActiveFilter && data.totalAvailableCount > 0}
              onResetFilter={handleResetFilter}
            />
          )}
        </section>

        {/* Edukasi Profil Risiko RDPU & Pemisahan Peran */}
        <RdpuRiskEducationSection />
      </div>
    );
  };

  return (
    <InvestmentShell user={shellUser}>
      {renderContent()}

      {/* Modal Pratinjau Cepat Detail Produk */}
      {previewProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Detail produk ${previewProduct.name}`}
        >
          <div
            className="fixed inset-0 bg-[#0B192C]/55 backdrop-blur-[2px]"
            onClick={() => setPreviewProduct(null)}
            aria-hidden="true"
          />
          <div className="relative z-50 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-orca-card border border-orca-border-subtle bg-orca-surface-canvas shadow-orca-modal">
            <div className="flex items-center justify-between gap-3 border-b border-orca-border-subtle bg-white px-5 py-3.5">
              <p className="font-heading text-sm font-semibold text-orca-ink-heading">
                Pratinjau Detail Produk RDPU
              </p>
              <button
                type="button"
                onClick={() => setPreviewProduct(null)}
                aria-label="Tutup pratinjau produk"
                className="grid h-12 w-12 place-items-center rounded-orca-btn text-orca-ink-muted transition-colors hover:bg-orca-surface-muted hover:text-orca-ink-heading focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
              >
                <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 sm:p-6">
              <RdpuProductDetailPanel product={previewProduct} mode="modal" />
            </div>

            <div className="flex flex-col-reverse gap-2.5 border-t border-orca-border-subtle bg-white px-5 py-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setPreviewProduct(null)}
                className="w-full sm:w-auto"
              >
                Tutup
              </Button>
              <Link
                href={`${INVESTMENT_CATALOG_PATH}/${previewProduct.slug}`}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
              >
                <span>{C.openFullDetail}</span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </Link>
              {shellUser.accountType === 'employee' && (
                <Link
                  href={`${PROGRAM_CONSENT_PATH}?produk=${encodeURIComponent(previewProduct.slug)}`}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
                >
                  <FileCheck className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>Persetujuan Program</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </InvestmentShell>
  );
}
