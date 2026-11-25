'use client';

import * as React from 'react';
import { ParticipantLoadingSkeleton } from '../components/participant-status-screen';

/**
 * Tampilan loading PB-13 untuk rute tipis app/peserta/loading.tsx.
 */
export function ParticipantManagementLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas text-orca-ink-body">
      <div className="mx-auto max-w-[1000px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <ParticipantLoadingSkeleton />
      </div>
    </div>
  );
}
