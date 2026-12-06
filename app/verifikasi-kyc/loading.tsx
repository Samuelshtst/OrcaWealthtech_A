export default function VerifikasiKycLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas px-4 py-8 lg:pl-64">
      <div className="mx-auto max-w-[720px] rounded-orca-card border border-orca-border-subtle bg-white p-6 shadow-orca-card lg:p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-6 w-1/3 rounded-lg bg-orca-border-subtle" />
          <div className="h-20 rounded-xl bg-orca-border-subtle" />
          <div className="h-32 rounded-xl bg-orca-border-subtle" />
        </div>
        <p className="mt-4 text-sm text-orca-ink-muted">Memuat status verifikasi...</p>
      </div>
    </div>
  );
}
