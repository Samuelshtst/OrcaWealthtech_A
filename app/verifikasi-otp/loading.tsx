export default function VerifikasiOtpLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-orca-surface-canvas p-4">
      <div className="w-full max-w-[520px] rounded-orca-card border border-orca-border-subtle bg-white p-6 shadow-orca-card lg:p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-7 w-2/3 rounded-lg bg-orca-border-subtle" />
          <div className="h-4 w-5/6 rounded-lg bg-orca-border-subtle" />
          <div className="h-12 rounded-lg bg-orca-border-subtle" />
          <div className="h-12 rounded-lg bg-orca-border-subtle" />
          <div className="h-12 rounded-lg bg-orca-border-subtle" />
        </div>
        <p className="mt-4 text-sm text-orca-ink-muted">Mengirim kode...</p>
      </div>
    </div>
  );
}
