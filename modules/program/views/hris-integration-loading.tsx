import { HrisIntegrationLoadingSkeleton } from '../components/hris-status-screen';

/**
 * Tampilan loading rute /integrasi (PB-14).
 */
export function HrisIntegrationLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas px-4 py-8 sm:px-6 lg:ml-60 lg:px-8">
      <div className="mx-auto max-w-[1000px]">
        <HrisIntegrationLoadingSkeleton />
      </div>
    </div>
  );
}
