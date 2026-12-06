// Barrel export client-safe untuk modul investasi (PB-15 RDPU, PB-16 Persetujuan, PB-17 & PB-18 Orca Stream, PB-19 Riwayat, PB-20 Portofolio, PB-21 Orca Goals).

export * from './types/rdpu-catalog';
export * from './constants/rdpu-catalog';
export * from './schemas/rdpu-catalog-schema';
export { RdpuCatalogView } from './views/rdpu-catalog-view';
export { RdpuProductDetailView } from './views/rdpu-product-detail-view';
export { RdpuCatalogLoading } from './views/rdpu-catalog-loading';

export * from './types/program-consent';
export * from './constants/program-consent';
export * from './schemas/program-consent-schema';
export { ProgramConsentView } from './views/program-consent-view';
export { ProgramConsentLoading } from './views/program-consent-loading';

export * from './types/orca-stream';
export * from './constants/orca-stream';
export * from './schemas/orca-stream-schema';
export { OrcaStreamView } from './views/orca-stream-view';
export { OrcaStreamLoading } from './views/orca-stream-loading';

export * from './types/orca-stream-manage';
export * from './constants/orca-stream-manage';
export * from './schemas/orca-stream-manage-schema';
export { OrcaStreamManageView } from './views/orca-stream-manage-view';
export { OrcaStreamManageLoading } from './views/orca-stream-manage-loading';

export * from './types/transaction-history';
export * from './constants/transaction-history';
export * from './schemas/transaction-history-schema';
export { TransactionHistoryView } from './views/transaction-history-view';
export { TransactionHistoryLoading } from './views/transaction-history-loading';

export * from './types/portfolio';
export * from './constants/portfolio';
export * from './schemas/portfolio-schema';
export { PortfolioView } from './views/portfolio-view';
export { PortfolioLoading } from './views/portfolio-loading';

export * from './types/orca-goals';
export * from './constants/orca-goals';
export * from './utils/orca-goals-calculator';
export * from './schemas/orca-goals-schema';
export { OrcaGoalsView } from './views/orca-goals-view';
export { OrcaGoalsLoading } from './views/orca-goals-loading';

export * from './types/investor-account';
export * from './constants/investor-account';
export * from './schemas/investor-account-schema';
export { InvestorAccountView } from './views/investor-account-view';
export { InvestorAccountLoading } from './views/investor-account-loading';

export * from './types/investment-order';
export * from './constants/investment-order';
export * from './schemas/investment-order-schema';
export { InvestmentOrderView } from './views/investment-order-view';
export { InvestmentOrderLoading } from './views/investment-order-loading';
