export default function AktivitasLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas px-4 py-8 lg:pl-64">
      <div className="mx-auto max-w-[960px] space-y-4">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-orca-border-subtle" />
        <div className="h-4 w-80 animate-pulse rounded-lg bg-orca-border-subtle" />
        <div className="h-12 max-w-[420px] animate-pulse rounded-orca-input bg-orca-border-subtle" />
        <div className="h-28 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-64 animate-pulse rounded-orca-card bg-orca-border-subtle" />
      </div>
    </div>
  );
}
