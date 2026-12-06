'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  FileCheck,
  FileText,
  Landmark,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Card } from '@/shared/components/ui/card';
import { formatRupiah } from '@/shared/lib/format';
import { INVESTMENT_ORDER_PATH } from '../constants/investment-order';
import { PROGRAM_CONSENT_PATH } from '../constants/program-consent';
import {
  formatBpsToPercent,
  formatShortWibDate,
  formatWibDateTime,
  INVESTMENT_CATALOG_PATH,
  RDPU_COPY as C,
  RDPU_RISK_LEVEL_META,
} from '../constants/rdpu-catalog';
import type { RdpuProductSummary } from '../types/rdpu-catalog';
import {
  RdpuAlertBanner,
  RdpuNeutralDisclaimer,
  RdpuSyncStatusPill,
} from './rdpu-status-banner';

interface RdpuProductDetailPanelProps {
  product: RdpuProductSummary;
  mode?: 'page' | 'modal';
  canStartProgramConsent?: boolean;
  onBack?: () => void;
}

function DetailRow({
  label,
  value,
  isTabular = false,
}: {
  label: string;
  value: React.ReactNode;
  isTabular?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-orca-border-subtle py-2.5 text-sm first:border-t-0 first:pt-0 last:pb-0">
      <dt className="text-orca-ink-muted">{label}</dt>
      <dd
        className={`text-right font-medium text-orca-ink-heading ${isTabular ? 'tabular-nums' : ''}`}
      >
        {value}
      </dd>
    </div>
  );
}

function UnavailableText() {
  return <span className="font-normal text-orca-ink-muted">{C.notAvailable}</span>;
}

/**
 * Panel detail lengkap Produk RDPU (PB-15) — dapat dirender sebagai halaman penuh (/produk/[slug])
 * maupun di dalam Modal Pratinjau Cepat dari katalog.
 */
export function RdpuProductDetailPanel({
  product,
  mode = 'page',
  canStartProgramConsent = false,
  onBack,
}: RdpuProductDetailPanelProps) {
  const riskMeta = product.riskLevel ? RDPU_RISK_LEVEL_META[product.riskLevel] : null;
  const isStale = product.sourceSyncStatus !== 'up_to_date';

  const staleBannerMessage = isStale
    ? `${C.af05BannerPrefix} ${formatWibDateTime(product.sourceUpdatedAt)}.`
    : null;

  return (
    <div className="space-y-4">
      {mode === 'page' && (
        <div>
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              <span>{C.backToCatalog}</span>
            </button>
          ) : (
            <Link
              href={INVESTMENT_CATALOG_PATH}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              <span>{C.backToCatalog}</span>
            </Link>
          )}
        </div>
      )}

      {/* Header Identitas Produk */}
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="info" size="sm">
            Reksa Dana Pasar Uang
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
          <span className="text-xs font-medium text-orca-ink-muted tabular-nums">
            Kode: {product.productCode}
          </span>
        </div>

        {mode === 'page' ? (
          <h1 className="mt-2 font-heading text-[24px] font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
            {product.name}
          </h1>
        ) : (
          <h2 className="mt-2 font-heading text-[20px] font-bold leading-7 text-orca-ink-heading">
            {product.name}
          </h2>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-2.5 text-sm text-orca-ink-body">
          <span>
            Partner:{' '}
            <strong className="font-semibold text-orca-ink-heading">{product.partner.name}</strong>
          </span>
          <RdpuSyncStatusPill status={product.sourceSyncStatus} />
        </div>
      </div>

      {/* Banner Peringatan AF-05 bila pembaruan gagal / data stale */}
      {staleBannerMessage && <RdpuAlertBanner tone="warning" message={staleBannerMessage} className="mt-0" />}

      {/* Ringkasan Parameter Kunci (Angka Tabular) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-medium text-orca-ink-muted">
            Imbal Hasil Historis ({product.historicalReturnPeriod ?? '1 Tahun'})
          </p>
          <p
            className={`mt-1 font-heading text-xl font-bold tabular-nums ${
              product.historicalReturn1YrBps !== null
                ? 'text-orca-secondary'
                : 'text-orca-ink-muted'
            }`}
          >
            {product.historicalReturn1YrBps !== null
              ? formatBpsToPercent(product.historicalReturn1YrBps)
              : C.notAvailable}
          </p>
          <p className="mt-1 text-[11px] leading-4 text-orca-ink-muted tabular-nums">
            {product.historicalReturn1YrBps !== null
              ? `Per ${formatShortWibDate(product.historicalReturnAsOf)} (historis)`
              : 'Data sumber belum tersedia'}
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-medium text-orca-ink-muted">Tingkat Risiko</p>
          <p className="mt-1 font-heading text-xl font-bold text-orca-ink-heading">
            {riskMeta ? riskMeta.label : C.notAvailable}
          </p>
          <p className="mt-1 text-[11px] leading-4 text-orca-ink-muted">
            Instrumen pasar uang jangka pendek
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-medium text-orca-ink-muted">Minimum Investasi</p>
          <p
            className={`mt-1 font-heading text-xl font-bold tabular-nums ${
              product.minimumInvestmentIdr !== null
                ? 'text-orca-ink-heading'
                : 'text-orca-ink-muted'
            }`}
          >
            {product.minimumInvestmentIdr !== null
              ? formatRupiah(product.minimumInvestmentIdr)
              : C.notAvailable}
          </p>
          <p className="mt-1 text-[11px] leading-4 text-orca-ink-muted">
            Mengacu ketentuan mitra berizin
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-medium text-orca-ink-muted">Biaya Pengelolaan</p>
          <p
            className={`mt-1 font-heading text-xl font-bold tabular-nums ${
              product.managementFeeText ? 'text-orca-ink-heading' : 'text-orca-ink-muted'
            }`}
          >
            {product.managementFeeText ?? C.notAvailable}
          </p>
          <p className="mt-1 text-[11px] leading-4 text-orca-ink-muted">
            Sesuai prospektus sumber resmi
          </p>
        </Card>
      </div>

      {/* Catatan khusus imbal hasil historis */}
      <p className="rounded-xl border border-orca-border-subtle bg-orca-surface-muted/70 px-4 py-2.5 text-xs leading-5 text-orca-ink-body">
        {C.historicalReturnNotice}
      </p>

      {/* Grid 2 Kolom sesuai wf15 & mo15 */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Ringkasan & Prospektus */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
            <h3 className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
              Ringkasan &amp; Prospektus
            </h3>
          </div>
          <div className="space-y-3 text-sm leading-6 text-orca-ink-body">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-orca-ink-muted">
                Ringkasan Produk
              </h4>
              <p className="mt-1">{product.summary ?? <UnavailableText />}</p>
            </div>
            <div className="border-t border-orca-border-subtle pt-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-orca-ink-muted">
                Ringkasan Prospektus
              </h4>
              <p className="mt-1">{product.prospectusSummary ?? <UnavailableText />}</p>
            </div>
            {product.prospectusUrl && (
              <div className="pt-1">
                <a
                  href={product.prospectusUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-orca-btn border border-orca-border px-4 text-sm font-semibold text-orca-secondary transition-colors hover:border-orca-secondary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  <span>Referensi Dokumen Prospektus</span>
                  <ExternalLink className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        </Card>

        {/* Biaya & Pihak Pengelola */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Landmark className="h-5 w-5 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
            <h3 className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
              Pengelola, Kustodian &amp; Biaya
            </h3>
          </div>
          <dl>
            <DetailRow
              label="Manajer Investasi"
              value={product.investmentManager ?? <UnavailableText />}
            />
            <DetailRow
              label="Bank Kustodian"
              value={product.custodianBank ?? <UnavailableText />}
            />
            <DetailRow
              label="Minimum Investasi"
              value={
                product.minimumInvestmentIdr !== null ? (
                  formatRupiah(product.minimumInvestmentIdr)
                ) : (
                  <UnavailableText />
                )
              }
              isTabular
            />
            <DetailRow
              label="Biaya pengelolaan"
              value={product.managementFeeText ?? <UnavailableText />}
              isTabular
            />
            <DetailRow
              label="Biaya lain"
              value={product.otherFeeText ?? <UnavailableText />}
            />
          </dl>
        </Card>

        {/* Risiko */}
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert
              className="h-5 w-5 text-orca-status-warning"
              strokeWidth={2}
              aria-hidden="true"
            />
            <h3 className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
              Risiko
            </h3>
          </div>
          <p className="text-sm leading-6 text-orca-ink-body">
            {product.riskDisclosure ?? <UnavailableText />}
          </p>
          {riskMeta && (
            <p className="rounded-lg bg-orca-surface-canvas p-3 text-xs leading-5 text-orca-ink-muted">
              <strong className="text-orca-ink-heading">Profil Risiko {riskMeta.label}:</strong>{' '}
              {riskMeta.description}
            </p>
          )}
        </Card>

        {/* Sumber dan Pembaruan */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck
              className="h-5 w-5 text-orca-status-success"
              strokeWidth={2}
              aria-hidden="true"
            />
            <h3 className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
              Sumber dan Pembaruan
            </h3>
          </div>
          <dl>
            <DetailRow label="Sumber (Partner)" value={product.partner.name} />
            <DetailRow
              label="Otoritas &amp; Izin"
              value={
                product.partner.licenseAuthority ? (
                  <span>
                    {product.partner.licenseAuthority}
                    {product.partner.licenseNumber ? ` — ${product.partner.licenseNumber}` : ''}
                  </span>
                ) : (
                  <UnavailableText />
                )
              }
            />
            <DetailRow
              label="Diperbarui"
              value={formatWibDateTime(product.sourceUpdatedAt)}
              isTabular
            />
            <DetailRow
              label="Status data"
              value={<RdpuSyncStatusPill status={product.sourceSyncStatus} />}
            />
          </dl>
        </Card>
      </div>

      {/* Kartu Aksi Pembelian Langsung RDPU (PB-29) */}
      {mode === 'page' && (
        <Card className="border-orca-border bg-white">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-orca-surface-muted text-orca-secondary">
                <ShoppingBag className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-heading text-base font-semibold text-orca-ink-heading">
                  Pesan Pembelian Langsung Produk RDPU
                </h3>
                <p className="mt-1 text-xs leading-5 text-orca-ink-body">
                  Buat pesanan pembelian langsung untuk <strong>{product.name}</strong> (memerlukan
                  KYC berhasil, akun investor aktif, dan persetujuan investasi).
                </p>
              </div>
            </div>
            <Link
              href={`${INVESTMENT_ORDER_PATH}?produk=${encodeURIComponent(product.slug)}`}
              className="inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
            >
              <span>Beli Produk Ini</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        </Card>
      )}

      {/* Kartu Aksi Lanjutan ke Persetujuan Eksplisit PB-16 (khusus karyawan peserta program) */}
      {canStartProgramConsent && mode === 'page' && (
        <Card className="border-orca-accent/60 bg-white">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-orca-surface-muted text-orca-secondary">
                <FileCheck className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-heading text-base font-semibold text-orca-ink-heading">
                  Aktifkan Program Investasi Berkala (Payroll)
                </h3>
                <p className="mt-1 text-xs leading-5 text-orca-ink-body">
                  Tinjau ketentuan program, atur nominal atau persentase berkala, dan berikan
                  persetujuan eksplisit Anda untuk produk <strong>{product.name}</strong>. Belum
                  ada instruksi pemotongan gaji yang dibuat sebelum Anda mengonfirmasi persetujuan.
                </p>
              </div>
            </div>
            <Link
              href={`${PROGRAM_CONSENT_PATH}?produk=${encodeURIComponent(product.slug)}`}
              className="inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
            >
              <span>Lanjutkan ke Persetujuan Program</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        </Card>
      )}

      {/* Disclaimer Netral & Batas PB-15 */}
      <RdpuNeutralDisclaimer showBoundaryNote className="mt-2" />
    </div>
  );
}
