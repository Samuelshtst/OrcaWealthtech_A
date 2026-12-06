import { INVESTMENT_ORDER_COPY as C } from '../constants/investment-order';

/** Skeleton loading PB-29 (#E2E8F0) sesuai wf29 & mo29. */
export function InvestmentOrderLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas px-4 py-8 lg:ml-60 lg:px-8">
      <div className="mx-auto max-w-[820px] space-y-4">
        <div className="h-8 w-52 animate-pulse rounded-lg bg-[#E2E8F0]" />
        <div className="h-4 w-72 animate-pulse rounded bg-[#E2E8F0]" />
        <div className="rounded-orca-card border border-orca-border-subtle bg-white p-6 shadow-orca-card">
          <div className="animate-pulse space-y-3">
            <div className="h-7 w-1/2 rounded-lg bg-[#E2E8F0]" />
            <div className="h-20 w-full rounded-xl bg-[#E2E8F0]" />
            <div className="h-20 w-full rounded-xl bg-[#E2E8F0]" />
            <div className="h-12 w-full rounded-lg bg-[#E2E8F0]" />
          </div>
          <p className="mt-4 text-sm text-orca-ink-muted">{C.loadingProducts}</p>
        </div>
      </div>
    </div>
  );
}
