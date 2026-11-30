import { ORCA_GOALS_COPY as C } from '../constants/orca-goals';

export function OrcaGoalsLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas text-orca-ink-body lg:pl-60">
      <div className="mx-auto max-w-[1000px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-4 w-40 animate-pulse rounded bg-[#E2E8F0]" />
            <div className="h-8 w-44 animate-pulse rounded-lg bg-[#E2E8F0]" />
          </div>
          <div className="h-12 w-40 animate-pulse rounded-orca-btn bg-[#E2E8F0]" />
        </div>

        <div className="h-14 w-full animate-pulse rounded-xl bg-[#E2E8F0]" />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="h-32 animate-pulse rounded-orca-card bg-[#E2E8F0]" />
          <div className="h-32 animate-pulse rounded-orca-card bg-[#E2E8F0]" />
          <div className="h-32 animate-pulse rounded-orca-card bg-[#E2E8F0]" />
        </div>

        <div className="space-y-3 rounded-orca-card border border-orca-border-subtle bg-white p-4 lg:p-6">
          <div className="h-24 animate-pulse rounded-2xl bg-[#E2E8F0] lg:h-12" />
          <div className="h-24 animate-pulse rounded-2xl bg-[#E2E8F0] lg:h-12" />
          <div className="h-24 animate-pulse rounded-2xl bg-[#E2E8F0] lg:h-12" />
          <p className="pt-2 text-sm text-orca-ink-muted">{C.loadingText}</p>
        </div>
      </div>
    </div>
  );
}
