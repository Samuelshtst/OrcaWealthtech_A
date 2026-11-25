import { ProgramConsentSkeleton } from '../components/program-consent-status-screen';

export function ProgramConsentLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas px-4 py-8 sm:px-6 lg:pl-68 lg:pr-8">
      <div className="mx-auto max-w-[1000px]">
        <ProgramConsentSkeleton />
      </div>
    </div>
  );
}
