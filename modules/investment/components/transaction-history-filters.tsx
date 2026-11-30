'use client';

import * as React from 'react';
import { Calendar, Filter, RotateCcw, Search } from 'lucide-react';
import { Button, Input } from '@/shared/components/ui';
import {
  DATE_RANGE_FILTER_OPTIONS,
  RECORD_TYPE_FILTER_OPTIONS,
  STATUS_FILTER_OPTIONS,
  TRANSACTION_HISTORY_COPY as C,
} from '../constants/transaction-history';
import type {
  HistoryDateRangeFilter,
  HistoryRecordTypeFilter,
  HistoryStatusFilter,
  TransactionHistoryFilterParams,
} from '../types/transaction-history';

interface TransactionHistoryFiltersProps {
  filters: TransactionHistoryFilterParams;
  isBusy: boolean;
  onChange: (next: Partial<TransactionHistoryFilterParams>) => void;
  onReset: () => void;
}

export function TransactionHistoryFilters({
  filters,
  isBusy,
  onChange,
  onReset,
}: TransactionHistoryFiltersProps) {
  const [searchInput, setSearchInput] = React.useState(filters.query ?? '');

  React.useEffect(() => {
    setSearchInput(filters.query ?? '');
  }, [filters.query]);

  const hasActiveFilter =
    filters.recordType !== 'ALL' ||
    filters.status !== 'ALL' ||
    filters.dateRange !== 'ALL' ||
    Boolean(filters.query?.trim()) ||
    Boolean(filters.startDate) ||
    Boolean(filters.endDate);

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onChange({ query: searchInput.trim() || null, page: 1 });
  };

  return (
    <div className="space-y-3 border-b border-orca-border-subtle bg-white p-4">
      {/* Baris 1: Segmented Tab Jenis + Input Pencarian (sesuai wf19 & mo19) */}
      <div className="grid gap-3 lg:grid-cols-[auto_1fr] lg:items-center">
        <div
          role="group"
          aria-label="Filter jenis riwayat"
          className="inline-flex gap-1 rounded-orca-input bg-orca-surface-muted p-1"
        >
          {RECORD_TYPE_FILTER_OPTIONS.map((opt) => {
            const isActive = filters.recordType === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                disabled={isBusy}
                aria-pressed={isActive}
                onClick={() =>
                  onChange({
                    recordType: opt.value as HistoryRecordTypeFilter,
                    page: 1,
                  })
                }
                className={`min-h-[48px] flex-1 rounded-md px-3.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:opacity-60 ${
                  isActive
                    ? 'border border-orca-accent bg-white text-orca-primary shadow-sm'
                    : 'text-orca-ink-muted hover:text-orca-ink-heading'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="flex-1">
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              disabled={isBusy}
              placeholder={C.searchPlaceholder}
              aria-label={C.searchPlaceholder}
              leftIcon={<Search className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
            />
          </div>
          <Button
            type="submit"
            variant="secondary"
            disabled={isBusy}
            className="shrink-0"
          >
            Cari
          </Button>
        </form>
      </div>

      {/* Baris 2: Filter Status & Filter Rentang Waktu */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
        <div className="space-y-1">
          <label
            htmlFor="pb19-status-filter"
            className="flex items-center gap-1.5 text-xs font-semibold text-orca-ink-muted"
          >
            <Filter className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            <span>Filter Status</span>
          </label>
          <select
            id="pb19-status-filter"
            value={filters.status}
            disabled={isBusy}
            onChange={(e) =>
              onChange({
                status: e.target.value as HistoryStatusFilter,
                page: 1,
              })
            }
            className="min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-3.5 text-sm font-medium text-orca-ink-heading transition-colors hover:border-orca-secondary focus:border-orca-accent focus:outline-none focus:ring-2 focus:ring-orca-accent/25 disabled:cursor-not-allowed disabled:bg-orca-surface-muted disabled:text-orca-ink-muted"
          >
            {STATUS_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="pb19-range-filter"
            className="flex items-center gap-1.5 text-xs font-semibold text-orca-ink-muted"
          >
            <Calendar className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            <span>Rentang Waktu</span>
          </label>
          <select
            id="pb19-range-filter"
            value={filters.dateRange}
            disabled={isBusy}
            onChange={(e) => {
              const nextRange = e.target.value as HistoryDateRangeFilter;
              onChange({
                dateRange: nextRange,
                startDate: nextRange === 'CUSTOM' ? filters.startDate : null,
                endDate: nextRange === 'CUSTOM' ? filters.endDate : null,
                page: 1,
              });
            }}
            className="min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-3.5 text-sm font-medium text-orca-ink-heading transition-colors hover:border-orca-secondary focus:border-orca-accent focus:outline-none focus:ring-2 focus:ring-orca-accent/25 disabled:cursor-not-allowed disabled:bg-orca-surface-muted disabled:text-orca-ink-muted"
          >
            {DATE_RANGE_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilter && (
          <Button
            type="button"
            variant="ghost"
            disabled={isBusy}
            onClick={() => {
              setSearchInput('');
              onReset();
            }}
            leftIcon={<RotateCcw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />}
            className="w-full lg:w-auto"
          >
            {C.resetFilterLabel}
          </Button>
        )}
      </div>

      {/* Rentang Tanggal Kustom bila dateRange === 'CUSTOM' */}
      {filters.dateRange === 'CUSTOM' && (
        <div className="grid gap-3 rounded-orca-input border border-orca-border-subtle bg-orca-surface-canvas p-3 sm:grid-cols-2">
          <Input
            type="date"
            label="Tanggal Mulai"
            value={filters.startDate ?? ''}
            disabled={isBusy}
            onChange={(e) =>
              onChange({
                dateRange: 'CUSTOM',
                startDate: e.target.value || null,
                page: 1,
              })
            }
          />
          <Input
            type="date"
            label="Tanggal Selesai"
            value={filters.endDate ?? ''}
            disabled={isBusy}
            onChange={(e) =>
              onChange({
                dateRange: 'CUSTOM',
                endDate: e.target.value || null,
                page: 1,
              })
            }
          />
        </div>
      )}
    </div>
  );
}
