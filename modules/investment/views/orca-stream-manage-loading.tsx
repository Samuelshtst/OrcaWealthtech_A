import * as React from 'react';
import { OrcaStreamManageSkeleton } from '../components/orca-stream-manage-status-screen';

/** Tampilan loading rute PB-18 (`/orca-stream/instruksi/[id]`). */
export function OrcaStreamManageLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas px-4 py-6 sm:px-6 lg:pl-64 lg:pr-8 lg:py-8">
      <div className="mx-auto max-w-[1000px]">
        <OrcaStreamManageSkeleton />
      </div>
    </div>
  );
}
