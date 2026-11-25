'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { loadRdpuProductDetailAction } from '../actions/rdpu-catalog-action';
import { InvestmentShell } from '../components/investment-shell';
import { RdpuProductDetailPanel } from '../components/rdpu-product-detail-panel';
import { RdpuRiskEducationSection } from '../components/rdpu-risk-education-section';
import { RdpuAlertBanner } from '../components/rdpu-status-banner';
import {
  RdpuCatalogSkeleton,
  RdpuStatusScreen,
  type RdpuStatusScreenKind,
} from '../components/rdpu-status-screen';
import { INVESTMENT_CATALOG_PATH, RDPU_COPY as C } from '../constants/rdpu-catalog';
import type { RdpuDetailInitialState, RdpuProductSummary } from '../types/rdpu-catalog';

interface RdpuProductDetailViewProps {
  slug: string;
  initialState: RdpuDetailInitialState;
}

/**
 * Halaman Detail Produk RDPU (/produk/[slug]) sesuai wf15 & mo15.
 * Mendukung pemulihan EF-02 (tetap mempertahankan tombol Kembali ke Katalog),
 * AF-04 (Produk Tidak Tersedia), AF-05 (Stale), dan AF-06 ("Tidak tersedia").
 */
export function RdpuProductDetailView({ slug, initialState }: RdpuProductDetailViewProps) {
  const [product, setProduct] = React.useState<RdpuProductSummary | null>(
    initialState.kind === 'ready' ? initialState.product : null
  );
  const [statusScreen, setStatusScreen] = React.useState<
    'none' | 'loading' | RdpuStatusScreenKind
  >(() => {
    if (initialState.kind === 'ready') return 'none';
    if (initialState.kind === 'not_found') return 'not_found';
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
  const [isRetrying, setIsRetrying] = React.useState(false);

  const shellUser =
    initialState.kind === 'ready' ? initialState.user : initialState.sessionUser;

  const handleRetryDetail = async () => {
    setIsRetrying(true);
    setStatusScreen('loading');
    try {
      const result = await loadRdpuProductDetailAction(slug);
      if (result.ok) {
        setProduct(result.product);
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

      if (result.code === 'NOT_FOUND') {
        setStatusScreen('not_found');
        setStatusMessage(result.message);
        return;
      }

      setStatusScreen('load_failed');
      setStatusMessage(result.message);
    } catch {
      setStatusScreen('load_failed');
      setStatusMessage(C.ef02Banner);
    } finally {
      setIsRetrying(false);
    }
  };

  const renderContent = () => {
    if (statusScreen === 'loading') {
      return <RdpuCatalogSkeleton />;
    }

    if (statusScreen === 'load_failed') {
      // EF-02: Pertahankan akses Kembali ke Katalog di atas banner error
      return (
        <div>
          <Link
            href={INVESTMENT_CATALOG_PATH}
            className="mb-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            <span>{C.backToCatalog}</span>
          </Link>
          <RdpuAlertBanner
            tone="error"
            message={statusMessage ?? C.ef02Banner}
            isRetrying={isRetrying}
            onRetry={() => void handleRetryDetail()}
            className="mt-0"
          />
        </div>
      );
    }

    if (statusScreen !== 'none') {
      return (
        <RdpuStatusScreen
          kind={statusScreen}
          message={statusMessage}
          actionHref={noAccessAction?.href}
          actionLabel={noAccessAction?.label}
        />
      );
    }

    if (!product) {
      return <RdpuStatusScreen kind="not_found" message={C.af04Message} />;
    }

    return (
      <div>
        <RdpuProductDetailPanel
          product={product}
          mode="page"
          canStartProgramConsent={shellUser.accountType === 'employee'}
        />
        <RdpuRiskEducationSection />
      </div>
    );
  };

  return <InvestmentShell user={shellUser}>{renderContent()}</InvestmentShell>;
}
