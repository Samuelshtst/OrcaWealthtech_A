import * as React from 'react';
import { RdpuCatalogSkeleton } from '../components/rdpu-status-screen';

export function RdpuCatalogLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas pb-28 lg:ml-60 lg:pb-10">
      <div className="mx-auto max-w-[1000px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <RdpuCatalogSkeleton />
      </div>
    </div>
  );
}
