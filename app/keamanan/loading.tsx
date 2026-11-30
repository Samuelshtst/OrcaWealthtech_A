export default function KeamananLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas px-4 py-8 lg:pl-64">
      <div className="mx-auto max-w-[960px] space-y-6">
        <div className="space-y-2">
          <div className="h-8 w-64 animate-pulse rounded-lg bg-orca-border-subtle" />
          <div className="h-4 w-80 animate-pulse rounded-lg bg-orca-border-subtle" />
        </div>
        <div className="h-80 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-72 animate-pulse rounded-orca-card bg-orca-border-subtle" />
      </div>
    </div>
  );
}
