import { OrganizationLoadingSkeleton } from '../components/organization-status-screen';

/**
 * Tampilan loading rute `/organisasi` sesuai wf12 & mo12.
 */
export function OrganizationSettingsLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas px-4 py-6 sm:px-6 lg:ml-60 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-[1000px]">
        <OrganizationLoadingSkeleton />
      </div>
    </div>
  );
}
