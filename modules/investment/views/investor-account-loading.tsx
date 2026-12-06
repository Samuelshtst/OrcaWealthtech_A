import { INVESTOR_ACCOUNT_COPY as C } from '../constants/investor-account';

/** Skeleton loading PB-28 (#E2E8F0) sesuai wf28 & mo28. */
export function InvestorAccountLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas px-4 py-8 lg:ml-60 lg:px-8">
      <div className="mx-auto max-w-[780px] space-y-4">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-[#E2E8F0]" />
        <div className="h-4 w-72 animate-pulse rounded bg-[#E2E8F0]" />
        <div className="rounded-orca-card border border-orca-border-subtle bg-white p-6 shadow-orca-card">
          <div className="animate-pulse space-y-3">
            <div className="h-7 w-1/2 rounded-lg bg-[#E2E8F0]" />
            <div className="h-5 w-full rounded-lg bg-[#E2E8F0]" />
            <div className="h-5 w-3/4 rounded-lg bg-[#E2E8F0]" />
            <div className="h-12 w-full rounded-xl bg-[#E2E8F0]" />
          </div>
          <p className="mt-4 text-sm text-orca-ink-muted">{C.loadingStatus}</p>
        </div>
      </div>
    </div>
  );
}
