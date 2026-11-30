import * as React from 'react';
import { ORCA_POD_COPY as C } from '../constants/orca-pod';
import { OrcaPodLoadingSkeleton } from '../components/orca-pod-status-screen';

/**
 * Tampilan pemuatan rute tipis PB-23 (app/orca-pod/loading.tsx).
 */
export function OrcaPodLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas text-orca-ink-body">
      <div className="mx-auto max-w-[1000px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <header className="mb-6">
          <h1 className="font-heading text-[24px] font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
            {C.pageTitle}
          </h1>
          <p className="mt-1 text-sm text-orca-ink-body">{C.pageSubtitle}</p>
        </header>
        <OrcaPodLoadingSkeleton />
      </div>
    </div>
  );
}
