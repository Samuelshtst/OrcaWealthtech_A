import * as React from 'react';
import { OrcaSonarLoadingSkeleton } from '../components/orca-sonar-status-screen';
import { ORCA_SONAR_COPY as C } from '../constants/orca-sonar';

/**
 * Fallback loading skeleton untuk rute /orca-sonar & /orca-sonar/[slug].
 */
export function OrcaSonarLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1200px]">
        <div className="mb-6">
          <div className="h-8 w-44 animate-pulse rounded-lg bg-orca-border-subtle" />
          <p className="mt-2 text-sm text-orca-ink-muted">{C.loadingText}</p>
        </div>
        <OrcaSonarLoadingSkeleton />
      </div>
    </div>
  );
}
