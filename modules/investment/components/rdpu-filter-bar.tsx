'use client';

import * as React from 'react';
import { Filter, RotateCcw, Search } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Input } from '@/shared/components/ui/input';
import {
  RDPU_COPY as C,
  RDPU_MIN_INVESTMENT_FILTERS,
  RDPU_SORT_OPTIONS,
} from '../constants/rdpu-catalog';
import type {
  AppliedRdpuCatalogFilter,
  RdpuPartnerSummary,
  RdpuSortOption,
} from '../types/rdpu-catalog';

interface RdpuFilterBarProps {
  filter: AppliedRdpuCatalogFilter;
  partners: RdpuPartnerSummary[];
  displayedCount: number;
  totalCount: number;
  isLoading?: boolean;
  onChange: (next: AppliedRdpuCatalogFilter) => void;
  onReset: () => void;
}

export function RdpuFilterBar({
  filter,
  partners,
  displayedCount,
  totalCount,
  isLoading = false,
  onChange,
  onReset,
}: RdpuFilterBarProps) {
  const hasActiveFilter =
    filter.search.trim().length > 0 ||
    filter.partnerCode.length > 0 ||
    filter.maxMinInvestment !== null ||
    filter.sortBy !== 'default';

  const selectClassName =
    'min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-orca-surface-card px-3.5 py-2.5 text-sm text-orca-ink-heading transition-colors hover:border-orca-secondary focus:border-orca-accent focus:outline-none focus:ring-2 focus:ring-orca-accent/25 disabled:cursor-not-allowed disabled:bg-orca-surface-muted disabled:text-orca-ink-muted';

  return (
    <Card className="mt-6 space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-orca-ink-heading">
          <Filter className="h-4 w-4 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
          <span>Cari &amp; Saring Produk RDPU</span>
        </div>
        <p className="text-xs text-orca-ink-muted tabular-nums">
          Menampilkan <strong className="text-orca-ink-heading">{displayedCount}</strong> dari{' '}
          <strong className="text-orca-ink-heading">{totalCount}</strong> produk RDPU berizin OJK
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* Pencarian */}
        <div className="min-w-0 sm:col-span-2 lg:col-span-4">
          <Input
            label="Kata kunci"
            value={filter.search}
            disabled={isLoading}
            onChange={(event) =>
              onChange({
                ...filter,
                search: event.target.value,
              })
            }
            placeholder="Cari nama produk RDPU, Manajer Investasi, atau Bank Kustodian..."
            leftIcon={<Search className="h-4 w-4" strokeWidth={2} aria-hidden="true" />}
          />
        </div>

        {/* Filter Partner Berizin */}
        <div className="min-w-0 space-y-1.5">
          <label
            htmlFor="rdpu-filter-partner"
            className="block text-[14px] font-semibold text-orca-ink-heading"
          >
            Partner Berizin
          </label>
          <select
            id="rdpu-filter-partner"
            disabled={isLoading}
            value={filter.partnerCode || 'all'}
            onChange={(event) =>
              onChange({
                ...filter,
                partnerCode: event.target.value === 'all' ? '' : event.target.value,
              })
            }
            className={selectClassName}
          >
            <option value="all">Semua Partner OJK</option>
            {partners.map((partner) => (
              <option key={partner.code} value={partner.code}>
                {partner.name}
              </option>
            ))}
          </select>
        </div>

        {/* Filter Minimum Investasi */}
        <div className="min-w-0 space-y-1.5">
          <label
            htmlFor="rdpu-filter-min-invest"
            className="block text-[14px] font-semibold text-orca-ink-heading"
          >
            Minimum Investasi
          </label>
          <select
            id="rdpu-filter-min-invest"
            disabled={isLoading}
            value={filter.maxMinInvestment ? String(filter.maxMinInvestment) : 'all'}
            onChange={(event) => {
              const selected = RDPU_MIN_INVESTMENT_FILTERS.find(
                (item) => item.value === event.target.value
              );
              onChange({
                ...filter,
                maxMinInvestment: selected?.amount ?? null,
              });
            }}
            className={selectClassName}
          >
            {RDPU_MIN_INVESTMENT_FILTERS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* Pengurutan */}
        <div className="min-w-0 space-y-1.5">
          <label
            htmlFor="rdpu-filter-sort"
            className="block text-[14px] font-semibold text-orca-ink-heading"
          >
            Urutkan
          </label>
          <select
            id="rdpu-filter-sort"
            disabled={isLoading}
            value={filter.sortBy}
            onChange={(event) =>
              onChange({
                ...filter,
                sortBy: event.target.value as RdpuSortOption,
              })
            }
            className={selectClassName}
          >
            {RDPU_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* Tombol Reset */}
        <div className="flex items-end">
          <Button
            type="button"
            variant="secondary"
            disabled={!hasActiveFilter || isLoading}
            onClick={onReset}
            leftIcon={<RotateCcw className="h-4 w-4" strokeWidth={2} />}
            className="w-full"
          >
            {C.resetFilterButton}
          </Button>
        </div>
      </div>
    </Card>
  );
}
