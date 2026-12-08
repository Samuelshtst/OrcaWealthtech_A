export function OrderProcessingLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas px-4 py-8 lg:ml-60 lg:px-8">
      <div className="mx-auto max-w-[920px] space-y-5 animate-pulse">
        <div className="h-8 w-64 rounded-lg bg-orca-border-subtle" />
        <div className="h-14 rounded-orca-btn bg-orca-border-subtle" />
        <div className="h-40 rounded-orca-card bg-orca-border-subtle" />
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="h-56 rounded-orca-card bg-orca-border-subtle" />
          <div className="h-56 rounded-orca-card bg-orca-border-subtle" />
        </div>
      </div>
    </div>
  );
}
