'use client';

import * as React from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Receipt,
} from 'lucide-react';
import { Button } from '@/shared/components/ui';
import { formatRupiah } from '@/shared/lib/format';
import {
  DISPLAY_STATUS_META,
  formatHistoryDate,
  formatHistoryDateTime,
  formatRecordCountText,
  TRANSACTION_HISTORY_COPY as C,
} from '../constants/transaction-history';
import type { TransactionHistoryRecord } from '../types/transaction-history';
import { TransactionStatusBadge } from './transaction-status-badge';

interface TransactionHistoryListProps {
  items: TransactionHistoryRecord[];
  selectedId: string | null;
  totalFilteredCount: number;
  page: number;
  totalPages: number;
  isBusy: boolean;
  onSelect: (record: TransactionHistoryRecord) => void;
  onPageChange: (nextPage: number) => void;
  onResetFilters: () => void;
}

function formatNominalDisplay(record: TransactionHistoryRecord): React.ReactNode {
  const nominal = record.confirmedAmountIdr ?? record.requestedAmountIdr;
  if (nominal == null) {
    return <span className="italic text-orca-ink-muted">{C.notAvailable}</span>;
  }
  return (
    <span className="font-medium text-orca-ink-heading tabular-nums">
      {formatRupiah(nominal)}
    </span>
  );
}

export function TransactionHistoryList({
  items,
  selectedId,
  totalFilteredCount,
  page,
  totalPages,
  isBusy,
  onSelect,
  onPageChange,
  onResetFilters,
}: TransactionHistoryListProps) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-orca-surface-muted text-orca-ink-muted">
          <Receipt className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </div>
        <p className="text-sm font-medium text-orca-ink-heading">
          {C.filteredEmptyMessage}
        </p>
        <div className="mt-4">
          <Button
            type="button"
            variant="secondary"
            disabled={isBusy}
            onClick={onResetFilters}
          >
            {C.resetFilterLabel}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header Tabel Desktop (5 kolom sesuai wf19 & mo19) */}
      <div
        role="row"
        className="hidden min-h-[48px] grid-cols-[120px_1fr_140px_210px_150px] items-center border-b border-orca-border-subtle bg-orca-surface-muted px-4 text-xs font-semibold text-orca-ink-muted lg:grid"
      >
        <span>Tanggal</span>
        <span>Produk</span>
        <span>Nominal</span>
        <span>Status</span>
        <span>Diperbarui</span>
      </div>

      {/* Daftar Baris (Kartu di Mobile, Baris Tabel di Desktop) */}
      <div className="flex flex-col gap-3 p-3 lg:gap-0 lg:p-0">
        {items.map((record) => {
          const isSelected = selectedId === record.id;
          const statusMeta = DISPLAY_STATUS_META[record.displayStatus];
          const updatedAtIso =
            record.sourceUpdatedAt ?? record.lastReceivedAt ?? record.eventDate;

          return (
            <button
              key={record.id}
              type="button"
              disabled={isBusy}
              aria-current={isSelected ? 'true' : undefined}
              onClick={() => onSelect(record)}
              className={`grid min-h-[48px] w-full grid-cols-1 items-center gap-1.5 rounded-orca-card border border-orca-border-subtle bg-white p-4 text-left transition-colors hover:bg-orca-surface-muted/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:opacity-60 lg:grid-cols-[120px_1fr_140px_210px_150px] lg:gap-2 lg:rounded-none lg:border-0 lg:border-t lg:px-4 lg:py-3.5 ${
                isSelected
                  ? 'border-orca-accent bg-orca-surface-muted/60 ring-2 ring-orca-accent/30 lg:ring-0 lg:border-l-4 lg:border-l-orca-accent'
                  : ''
              }`}
            >
              {/* Tanggal */}
              <div className="order-1 flex items-center justify-between gap-2 lg:order-none lg:block">
                <span className="text-sm font-semibold text-orca-ink-heading tabular-nums">
                  {formatHistoryDate(record.eventDate)}
                </span>
                <span className="text-[11px] font-medium text-orca-ink-muted lg:hidden">
                  {record.referenceCode}
                </span>
              </div>

              {/* Produk */}
              <div className="order-3 min-w-0 lg:order-none">
                <p className="truncate text-sm font-medium text-orca-ink-body">
                  {record.productName ? (
                    record.productName
                  ) : (
                    <span className="italic text-orca-ink-muted">{C.notAvailable}</span>
                  )}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-orca-ink-muted">
                  <span className="hidden tabular-nums lg:inline">{record.referenceCode}</span>
                  {record.isSandboxSimulated && (
                    <span className="inline-flex items-center gap-1 rounded bg-orca-surface-muted px-1.5 py-0.5 text-[10px] font-semibold text-orca-secondary">
                      <FlaskConical className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                      Sandbox
                    </span>
                  )}
                </div>
              </div>

              {/* Nominal */}
              <div className="order-4 text-sm lg:order-none">
                <span className="mr-1.5 text-xs text-orca-ink-muted lg:hidden">Nominal:</span>
                {formatNominalDisplay(record)}
              </div>

              {/* Status */}
              <div className="order-2 lg:order-none">
                <TransactionStatusBadge
                  label={statusMeta.label}
                  tone={statusMeta.tone}
                  size="sm"
                />
              </div>

              {/* Waktu Pembaruan */}
              <div className="order-5 text-xs text-orca-ink-muted tabular-nums lg:order-none">
                <span className="lg:hidden">Diperbarui </span>
                {formatHistoryDateTime(updatedAtIso)}
              </div>

              {/* EF-05: Transaksi belum ditautkan ke instruksi */}
              {record.isUnmatchedInstruction && (
                <div className="order-6 mt-1 flex items-center gap-1.5 text-xs text-orca-status-warning lg:col-span-5">
                  <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>{C.ef05UnmatchedNotice}</span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Footer Jumlah & Paginasi */}
      <div className="flex flex-col gap-3 border-t border-orca-border-subtle px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-orca-ink-muted">
          {formatRecordCountText(totalFilteredCount)}
        </p>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            disabled={isBusy || page <= 1}
            onClick={() => onPageChange(page - 1)}
            leftIcon={<ChevronLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />}
          >
            Sebelumnya
          </Button>
          <span className="text-sm font-medium text-orca-ink-muted tabular-nums">
            Halaman {page} dari {totalPages}
          </span>
          <Button
            type="button"
            variant="secondary"
            disabled={isBusy || page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            rightIcon={<ChevronRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />}
          >
            Berikutnya
          </Button>
        </div>
      </div>
    </div>
  );
}
