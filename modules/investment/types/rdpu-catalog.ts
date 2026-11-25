import type { AuthSessionUser } from '@/modules/auth/types/login';

export type RdpuRiskLevel = 'low' | 'moderate' | 'high';

export type RdpuSourceSyncStatus = 'up_to_date' | 'stale' | 'sync_failed';

export type RdpuSortOption = 'default' | 'return_desc' | 'min_invest_asc' | 'fee_asc';

export interface RdpuPartnerSummary {
  id: string;
  code: string;
  name: string;
  licenseAuthority: string | null;
  licenseNumber: string | null;
  verifiedAt: string | null;
}

export interface RdpuProductSummary {
  id: string;
  productCode: string;
  slug: string;
  name: string;
  category: 'rdpu';
  summary: string | null;
  riskLevel: RdpuRiskLevel | null;
  riskDisclosure: string | null;
  investmentManager: string | null;
  custodianBank: string | null;
  historicalReturn1YrBps: number | null;
  historicalReturnPeriod: string | null;
  historicalReturnAsOf: string | null;
  managementFeeText: string | null;
  managementFeeBps: number | null;
  otherFeeText: string | null;
  minimumInvestmentIdr: number | null;
  prospectusSummary: string | null;
  prospectusUrl: string | null;
  sourceSyncStatus: RdpuSourceSyncStatus;
  sourceUpdatedAt: string | null;
  lastSyncAttemptAt: string | null;
  lastSyncErrorCode: string | null;
  partner: RdpuPartnerSummary;
}

export interface RdpuCatalogFilter {
  search?: string;
  partnerCode?: string;
  maxMinInvestment?: number | null;
  sortBy?: RdpuSortOption;
}

export interface AppliedRdpuCatalogFilter {
  search: string;
  partnerCode: string;
  maxMinInvestment: number | null;
  sortBy: RdpuSortOption;
}

export interface RdpuCatalogData {
  user: AuthSessionUser;
  accountAccessNote: string;
  products: RdpuProductSummary[];
  totalAvailableCount: number;
  partners: RdpuPartnerSummary[];
  catalogSyncStatus: RdpuSourceSyncStatus;
  latestUpdatedAt: string | null;
  staleReferenceUpdatedAt: string | null;
  hasUnverifiedPartnerProducts: boolean;
  hasStaleProducts: boolean;
  appliedFilter: AppliedRdpuCatalogFilter;
  fetchedAt: string;
}

export type RdpuCatalogInitialState =
  | {
      kind: 'ready';
      data: RdpuCatalogData;
    }
  | {
      kind: 'no_access';
      sessionUser: AuthSessionUser;
      message: string;
      actionHref: string;
      actionLabel: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: AuthSessionUser;
      message: string;
    };

export type RdpuDetailInitialState =
  | {
      kind: 'ready';
      user: AuthSessionUser;
      product: RdpuProductSummary;
      hasUnverifiedPartnerProducts: boolean;
      fetchedAt: string;
    }
  | {
      kind: 'not_found';
      sessionUser: AuthSessionUser;
      message: string;
    }
  | {
      kind: 'no_access';
      sessionUser: AuthSessionUser;
      message: string;
      actionHref: string;
      actionLabel: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: AuthSessionUser;
      message: string;
    };

export type LoadRdpuCatalogResult =
  | {
      ok: true;
      data: RdpuCatalogData;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'NO_ACCESS' | 'SERVICE_UNAVAILABLE' | 'LOAD_FAILED';
      message: string;
      actionHref?: string;
      actionLabel?: string;
    };

export type LoadRdpuProductDetailResult =
  | {
      ok: true;
      user: AuthSessionUser;
      product: RdpuProductSummary;
      hasUnverifiedPartnerProducts: boolean;
      fetchedAt: string;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'NO_ACCESS' | 'NOT_FOUND' | 'SERVICE_UNAVAILABLE' | 'LOAD_FAILED';
      message: string;
      actionHref?: string;
      actionLabel?: string;
    };
