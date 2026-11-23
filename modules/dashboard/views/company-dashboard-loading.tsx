import * as React from 'react';
import { CompanyDashboardLoadingSkeleton } from '../components/company-dashboard-status-screen';

/**
 * Tampilan skeleton loading ringan untuk thin route app/dashboard/perusahaan/loading.tsx.
 */
export function CompanyDashboardLoadingView() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas text-orca-ink-body">
      <aside
        aria-hidden="true"
        className="fixed inset-y-0 left-0 hidden w-60 bg-orca-primary p-6 lg:block"
      >
        <div className="h-10 w-36 animate-pulse rounded-orca-input bg-white/15" />
        <div className="mt-8 space-y-2">
          <div className="h-12 animate-pulse rounded-orca-btn bg-white/15" />
          <div className="h-12 animate-pulse rounded-orca-btn bg-white/10" />
        </div>
      </aside>

      <div className="sticky top-0 z-30 flex min-h-[64px] items-center justify-between border-b border-orca-border-subtle bg-white px-4 lg:hidden">
        <div className="h-9 w-32 animate-pulse rounded-orca-input bg-orca-border-subtle" />
        <div className="h-10 w-10 animate-pulse rounded-full bg-orca-border-subtle" />
      </div>

      <main className="pb-28 lg:ml-60 lg:pb-8">
        <div className="mx-auto max-w-[1000px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <CompanyDashboardLoadingSkeleton />
        </div>
      </main>
    </div>
  );
}
