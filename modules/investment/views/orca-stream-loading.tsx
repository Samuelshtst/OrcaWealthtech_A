import * as React from 'react';
import { OrcaStreamSkeleton } from '../components/orca-stream-status-screen';

/** Tampilan loading rute tipis /orca-stream sesuai wf.17. */
export function OrcaStreamLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas px-4 py-8 sm:px-6 lg:pl-64 lg:pr-8">
      <div className="mx-auto max-w-[1000px]">
        <OrcaStreamSkeleton />
      </div>
    </div>
  );
}
