import * as React from 'react';
import { Card } from '@/shared/components/ui';
import { PORTFOLIO_COPY as C } from '../constants/portfolio';

export function PortfolioLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas text-orca-ink-body">
      <div className="mx-auto max-w-[1000px] px-4 py-6 sm:px-6 lg:ml-60 lg:px-8 lg:py-8">
        <div className="space-y-4 lg:space-y-6">
          <div className="animate-pulse space-y-2">
            <div className="h-4 w-40 rounded bg-orca-border-subtle" />
            <div className="h-8 w-44 rounded-lg bg-orca-border-subtle" />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
            <Card className="p-4 lg:p-6">
              <div className="animate-pulse space-y-3">
                <div className="h-6 w-48 rounded-lg bg-orca-border-subtle" />
                <div className="h-10 w-2/3 rounded-lg bg-orca-border-subtle" />
                <div className="h-20 w-full rounded-xl bg-orca-border-subtle" />
                <div className="h-5 w-full rounded-lg bg-orca-border-subtle" />
                <div className="h-5 w-5/6 rounded-lg bg-orca-border-subtle" />
              </div>
              <p className="mt-4 text-sm text-orca-ink-muted">{C.loadingText}</p>
            </Card>

            <Card className="p-4 lg:p-6">
              <div className="animate-pulse space-y-4">
                <div className="h-6 w-44 rounded-lg bg-orca-border-subtle" />
                <div className="space-y-2">
                  <div className="h-4 w-full rounded bg-orca-border-subtle" />
                  <div className="h-2.5 w-full rounded-full bg-orca-border-subtle" />
                </div>
                <div className="space-y-2">
                  <div className="h-4 w-5/6 rounded bg-orca-border-subtle" />
                  <div className="h-2.5 w-full rounded-full bg-orca-border-subtle" />
                </div>
                <div className="space-y-2">
                  <div className="h-4 w-2/3 rounded bg-orca-border-subtle" />
                  <div className="h-2.5 w-full rounded-full bg-orca-border-subtle" />
                </div>
              </div>
            </Card>
          </div>

          <Card className="p-4 lg:p-6">
            <div className="animate-pulse space-y-3">
              <div className="h-6 w-40 rounded-lg bg-orca-border-subtle" />
              <div className="h-12 w-full rounded-lg bg-orca-border-subtle" />
              <div className="h-12 w-full rounded-lg bg-orca-border-subtle" />
              <div className="h-12 w-full rounded-lg bg-orca-border-subtle" />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
