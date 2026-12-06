import { ReconciliationWorkspaceSkeleton } from '../components/reconciliation-status-screen';

export function ReconciliationLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1000px]">
        <ReconciliationWorkspaceSkeleton />
      </div>
    </div>
  );
}
