import 'server-only';
import { EMPLOYEE_DASHBOARD_COPY as C } from '../constants/employee-dashboard';
import type { EmployeeContributionSummary } from '../types/employee-dashboard';

/** Batas waktu (24 jam) sebelum data kontribusi ditandai sebagai belum diperbarui (AF-03). */
export const CONTRIBUTION_STALE_THRESHOLD_MS = 24 * 60 * 60 * 1000;

export interface OfficialContributionSnapshot {
  totalContribution: number;
  lastContribution: number | null;
  updatedAt: string;
  isStale?: boolean;
  sourceLabel?: string | null;
}

export interface ContributionSourceParams {
  userId: string;
  companyId: string;
}

export type ContributionSourceFetcher = (
  params: ContributionSourceParams
) => Promise<EmployeeContributionSummary>;

export function createEmptyContributionSummary(): EmployeeContributionSummary {
  return {
    status: 'empty',
    totalContribution: null,
    lastContribution: null,
    currency: 'IDR',
    updatedAt: null,
    isStale: false,
    sourceLabel: null,
  };
}

export function createUnavailableContributionSummary(
  errorMessage: string = C.partialErrorMessage
): EmployeeContributionSummary {
  return {
    status: 'unavailable',
    totalContribution: null,
    lastContribution: null,
    currency: 'IDR',
    updatedAt: null,
    isStale: false,
    sourceLabel: null,
    errorMessage,
  };
}

/**
 * Menormalkan snapshot resmi dari sumber transaksi/instruksi investasi (PB-14, PB-17–PB-19)
 * menjadi ringkasan tervalidasi (ready / stale / empty) tanpa mengarang angka.
 */
export function normalizeContributionSnapshot(
  snapshot: OfficialContributionSnapshot | null,
  now: Date = new Date()
): EmployeeContributionSummary {
  if (
    !snapshot ||
    !Number.isFinite(snapshot.totalContribution) ||
    snapshot.totalContribution <= 0
  ) {
    return createEmptyContributionSummary();
  }

  const updatedDate = new Date(snapshot.updatedAt);
  const hasValidDate = !Number.isNaN(updatedDate.getTime());
  const isOlderThanThreshold =
    hasValidDate && now.getTime() - updatedDate.getTime() > CONTRIBUTION_STALE_THRESHOLD_MS;
  const isStale = Boolean(snapshot.isStale) || isOlderThanThreshold;

  const safeLast =
    snapshot.lastContribution !== null &&
    Number.isFinite(snapshot.lastContribution) &&
    snapshot.lastContribution >= 0
      ? Math.round(snapshot.lastContribution)
      : null;

  return {
    status: isStale ? 'stale' : 'ready',
    totalContribution: Math.round(snapshot.totalContribution),
    lastContribution: safeLast,
    currency: 'IDR',
    updatedAt: hasValidDate ? updatedDate.toISOString() : null,
    isStale,
    sourceLabel: snapshot.sourceLabel ?? null,
  };
}

/**
 * Adapter baca-saja untuk sumber kontribusi resmi milik karyawan yang sedang login.
 * Sesuai us10 & uf10: PB-10 tidak menyimpan ulang ledger kontribusi di database dashboard.
 * Karena modul instruksi/transaksi (PB-17–PB-19) belum terpasang pada skema saat ini,
 * sumber mengembalikan empty state (AF-02) secara jujur tanpa angka simulasi palsu.
 */
export async function fetchOfficialContributionSummary(
  _params: ContributionSourceParams
): Promise<EmployeeContributionSummary> {
  return createEmptyContributionSummary();
}
