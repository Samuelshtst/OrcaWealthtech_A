'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Building2, Eye, Landmark, ShieldCheck } from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { formatRupiah } from '@/shared/lib/format';
import {
  formatBpsToPercent,
  formatShortWibDate,
  INVESTMENT_CATALOG_PATH,
  RDPU_COPY as C,
  RDPU_RISK_LEVEL_META,
} from '../constants/rdpu-catalog';
import type { RdpuProductSummary } from '../types/rdpu-catalog';
import { RdpuSyncStatusPill } from './rdpu-status-banner';

interface RdpuProductCardProps {
  product: RdpuProductSummary;
  isSelected?: boolean;
  onQuickPreview: (product: RdpuProductSummary) => void;
}

/**
 * Kartu Katalog Produk RDPU (PB-15) mengikuti wf15 & mo15:
 * - Tinggi sentuh minimal 48px pada seluruh kontrol interaktif
 * - Angka finansial memakai `.tabular-nums`
 * - Field kosong dari sumber tampil "Tidak tersedia" (AF-06) tanpa dikarang
 * - Imbal hasil diberi label historis eksplisit (AC-4)
 */
export function RdpuProductCard({
  product,
  isSelected = false,
  onQuickPreview,
}: RdpuProductCardProps) {
  const riskMeta = product.riskLevel ? RDPU_RISK_LEVEL_META[product.riskLevel] : null;
  const detailHref = `${INVESTMENT_CATALOG_PATH}/${product.slug}`;

  const historicalReturnDisplay =
    product.historicalReturn1YrBps !== null
      ? formatBpsToPercent(product.historicalReturn1YrBps)
      : C.notAvailable;

  const minInvestmentDisplay =
    product.minimumInvestmentIdr !== null
      ? formatRupiah(product.minimumInvestmentIdr)
      : C.notAvailable;

  const managementFeeDisplay = product.managementFeeText ?? C.notAvailable;

  return (
    <article
      className={`flex h-full flex-col justify-between rounded-orca-card border-2 bg-orca-surface-card p-5 shadow-orca-card transition-all duration-150 sm:p-6 ${
        isSelected
          ? 'border-orca-accent ring-4 ring-orca-accent/25'
          : 'border-orca-border-subtle hover:border-orca-accent'
      }`}
    >
      <div className="min-w-0">
        {/* Header Kartu */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info" size="sm">
                RDPU
              </Badge>
              {riskMeta ? (
                <Badge variant={riskMeta.tone} size="sm">
                  Risiko {riskMeta.label}
                </Badge>
              ) : (
                <Badge variant="muted" size="sm">
                  Risiko: {C.notAvailable}
                </Badge>
              )}
            </div>
            <h3 className="mt-2 font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
              <Link
                href={detailHref}
                className="rounded-md transition-colors hover:text-orca-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
              >
                {product.name}
              </Link>
            </h3>
          </div>
          <Link
            href={detailHref}
            aria-label={`Lihat detail ${product.name}`}
            className="grid h-12 w-12 shrink-0 place-items-center rounded-orca-btn text-orca-ink-muted transition-colors hover:bg-orca-surface-muted hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            <ArrowUpRight className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>

        {/* Partner & Pihak Berizin */}
        <div className="mt-3 space-y-1.5 text-sm text-orca-ink-body">
          <p className="flex min-w-0 items-center gap-2">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-orca-secondary"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span className="min-w-0 truncate">
              Partner: <strong className="font-semibold text-orca-ink-heading">{product.partner.name}</strong>
              {product.partner.licenseAuthority ? (
                <span className="ml-1.5 text-xs text-orca-ink-muted">
                  ({product.partner.licenseAuthority})
                </span>
              ) : null}
            </span>
          </p>
          <p className="flex min-w-0 items-center gap-2 text-xs text-orca-ink-muted">
            <Building2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span className="min-w-0 truncate">MI: {product.investmentManager ?? C.notAvailable}</span>
          </p>
          <p className="flex min-w-0 items-center gap-2 text-xs text-orca-ink-muted">
            <Landmark className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span className="min-w-0 truncate">Kustodian: {product.custodianBank ?? C.notAvailable}</span>
          </p>
        </div>

        {/* Parameter Numerik Tabular */}
        <dl className="mt-4 grid grid-cols-1 gap-2.5 rounded-xl border border-orca-border-subtle bg-orca-surface-canvas p-3 sm:grid-cols-3 sm:gap-2">
          <div>
            <dt className="text-[11px] font-medium text-orca-ink-muted">
              Historis {product.historicalReturnPeriod ?? '1 Thn'}
            </dt>
            <dd
              className={`mt-0.5 text-sm font-semibold tabular-nums ${
                product.historicalReturn1YrBps !== null
                  ? 'text-orca-secondary'
                  : 'text-orca-ink-muted'
              }`}
            >
              {historicalReturnDisplay}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium text-orca-ink-muted">Min. Investasi</dt>
            <dd
              className={`mt-0.5 text-sm font-semibold tabular-nums ${
                product.minimumInvestmentIdr !== null
                  ? 'text-orca-ink-heading'
                  : 'text-orca-ink-muted'
              }`}
            >
              {minInvestmentDisplay}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium text-orca-ink-muted">Biaya Kelola</dt>
            <dd
              className={`mt-0.5 text-sm font-semibold tabular-nums ${
                product.managementFeeText ? 'text-orca-ink-heading' : 'text-orca-ink-muted'
              }`}
            >
              {managementFeeDisplay}
            </dd>
          </div>
        </dl>

        {product.historicalReturn1YrBps !== null && (
          <p className="mt-2 text-[11px] leading-4 text-orca-ink-muted">
            *Data historis per {formatShortWibDate(product.historicalReturnAsOf)}, bukan jaminan imbal hasil.
          </p>
        )}
      </div>

      {/* Footer Tanggal Pembaruan + Aksi */}
      <div className="mt-4 border-t border-orca-border-subtle pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-orca-ink-muted">
          <span className="tabular-nums">
            Diperbarui {formatShortWibDate(product.sourceUpdatedAt)}
          </span>
          <RdpuSyncStatusPill status={product.sourceSyncStatus} />
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => onQuickPreview(product)}
            leftIcon={<Eye className="h-4 w-4" strokeWidth={2} />}
            className="w-full text-sm"
          >
            {C.quickPreview}
          </Button>
          <Link
            href={detailHref}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            <span>{C.viewDetail}</span>
            <ArrowUpRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
