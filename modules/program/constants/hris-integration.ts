import type {
  HrisAuthMethod,
  HrisIntegrationStatus,
  HrisPayrollCycleSchedule,
  HrisSyncRunStatus,
} from '../types/hris-integration';

export const HRIS_INTEGRATION_PATH = '/integrasi';
export const HRIS_PROFILE_PATH = '/profil';

export const HRIS_SANDBOX_ENVIRONMENT = 'sandbox' as const;

export const HRIS_PROVIDER_OPTIONS = [
  { value: 'VendorHR', label: 'VendorHR (Sandbox)' },
  { value: 'PayrollPro', label: 'PayrollPro (Sandbox)' },
  { value: 'HRCloud', label: 'HRCloud (Sandbox)' },
  { value: 'Talenta Sandbox', label: 'Talenta HRIS (Sandbox)' },
  { value: 'Gadjian Sandbox', label: 'Gadjian Payroll (Sandbox)' },
] as const;

export const HRIS_AUTH_METHOD_OPTIONS: ReadonlyArray<{
  value: HrisAuthMethod;
  label: string;
  placeholder: string;
}> = [
  {
    value: 'api_key',
    label: 'API Key',
    placeholder: 'sbx_api_contoh_12345678',
  },
  {
    value: 'bearer_token',
    label: 'Bearer Token (Simulasi)',
    placeholder: 'sbx_tok_contoh_12345678',
  },
  {
    value: 'oauth2_client_credentials',
    label: 'OAuth Client Credentials',
    placeholder: 'sbx_client_id:sbx_client_secret',
  },
  {
    value: 'basic_auth',
    label: 'Basic Auth (Sandbox)',
    placeholder: 'sbx_user:sbx_pass',
  },
] as const;

export const HRIS_PAYROLL_CYCLE_OPTIONS: ReadonlyArray<{
  value: HrisPayrollCycleSchedule;
  label: string;
  description: string;
}> = [
  {
    value: 'monthly_25',
    label: 'Bulanan — Tanggal 25 (Simulasi)',
    description: 'Jadwal simulasi sinkronisasi data karyawan tiap tanggal 25.',
  },
  {
    value: 'monthly_end',
    label: 'Bulanan — Akhir Bulan (Simulasi)',
    description: 'Jadwal simulasi sinkronisasi data karyawan pada hari kerja terakhir bulan.',
  },
  {
    value: 'biweekly',
    label: 'Dua Mingguan (Simulasi)',
    description: 'Jadwal simulasi sinkronisasi setiap 14 hari kalender.',
  },
  {
    value: 'manual_sandbox',
    label: 'Manual Uji Saja',
    description: 'Hanya dijalankan saat admin menekan tombol Sinkronisasi Uji.',
  },
] as const;

export const HRIS_AUDIT_ACTIONS = {
  integrationConfigured: 'hris.sandbox.configured',
  integrationUpdated: 'hris.sandbox.updated',
  connectionTested: 'hris.sandbox.tested',
  sandboxSynced: 'hris.sandbox.synced',
  nonSandboxDataRejected: 'hris.sandbox.non_sandbox_rejected',
  integrationDisconnected: 'hris.sandbox.disconnected',
} as const;

export const HRIS_CONNECTION_STATUS_BADGE: Record<
  HrisIntegrationStatus,
  { label: string; tone: 'success' | 'warning' | 'error' }
> = {
  connected: { label: 'Terhubung', tone: 'success' },
  disconnected: { label: 'Terputus', tone: 'warning' },
  error: { label: 'Galat', tone: 'error' },
};

export const HRIS_SYNC_RUN_STATUS_BADGE: Record<
  HrisSyncRunStatus,
  { label: string; tone: 'success' | 'warning' | 'error' | 'info' }
> = {
  running: { label: 'Berjalan', tone: 'info' },
  succeeded: { label: 'Berhasil', tone: 'success' },
  failed: { label: 'Gagal', tone: 'error' },
  rejected_non_sandbox_data: { label: 'Ditolak', tone: 'error' },
};

export function getAuthMethodLabel(method: HrisAuthMethod): string {
  return (
    HRIS_AUTH_METHOD_OPTIONS.find((item) => item.value === method)?.label ?? 'API Key'
  );
}

export function getPayrollCycleLabel(schedule: HrisPayrollCycleSchedule): string {
  return (
    HRIS_PAYROLL_CYCLE_OPTIONS.find((item) => item.value === schedule)?.label ??
    'Bulanan — Tanggal 25 (Simulasi)'
  );
}

/**
 * Microcopy baku Bahasa Indonesia selaras wf14-koneksi-hris-payroll-sandbox.md & mo14.
 */
export const HRIS_COPY = {
  pageTitle: 'Integrasi HRIS/Payroll',
  pageSubtitle: 'Uji koneksi HRIS/payroll di lingkungan sandbox.',
  sandboxModeBadge: 'Mode Sandbox',
  sandboxGuardrailBanner:
    'Mode Sandbox: tidak ada pemotongan gaji atau transaksi uang nyata.',
  sandboxGuardrailDetail:
    'Seluruh uji koneksi dan sinkronisasi data karyawan berjalan 100% dalam Mode Sandbox memakai data simulasi. Hasil pengujian tidak memicu pemotongan gaji, transfer dana, maupun transaksi investasi nyata.',
  credentialVaultNotice:
    'Kredensial disimpan aman pada secret vault dan tidak ditampilkan kembali.',
  credentialStoredNotice: 'Kredensial tersimpan aman dan tidak ditampilkan.',

  // Daftar & Detail
  addIntegrationButton: 'Tambah Integrasi',
  editIntegrationButton: 'Ubah Konfigurasi',
  connectionListHeading: 'Daftar Koneksi',
  detailHeading: 'Status Koneksi',
  historyHeading: 'Riwayat Sinkronisasi & Uji',
  emptyTitle: 'Belum ada integrasi',
  emptyDescription:
    'Tambahkan koneksi sandbox pertama untuk mulai menguji.',
  emptyApprovalRequired:
    'Integrasi dapat dibuat setelah perusahaan disetujui untuk uji integrasi sandbox.',
  selectConnectionPrompt:
    'Pilih koneksi untuk melihat status, jadwal simulasi, dan riwayat sinkronisasi.',
  noHistoryYet: 'Belum ada riwayat uji koneksi atau sinkronisasi simulasi.',

  // Tombol Aksi
  detailButton: 'Detail',
  backButton: 'Kembali',
  retestButton: 'Uji Ulang',
  retestingButton: 'Menguji Koneksi...',
  syncButton: 'Sinkronisasi Uji',
  syncingButton: 'Menjalankan Sinkronisasi...',
  disconnectButton: 'Putuskan Koneksi',
  disconnectingButton: 'Memutuskan Koneksi...',
  saveAndTestButton: 'Simpan dan Uji Koneksi',
  cancelButton: 'Batal',
  retryButton: 'Coba Lagi',

  // Form
  createFormTitle: 'Tambah Integrasi',
  editFormTitle: 'Perbarui Integrasi Sandbox',
  formSubtitle: 'Isi konfigurasi sandbox dari vendor Anda.',
  fieldNameLabel: 'Nama Integrasi',
  fieldNamePlaceholder: 'HRIS Contoh Sandbox',
  fieldProviderLabel: 'Penyedia HRIS/Payroll',
  fieldProviderPlaceholder: 'Pilih penyedia',
  fieldEndpointLabel: 'Endpoint Sandbox',
  fieldEndpointPlaceholder: 'https://sandbox.vendor.co.id/api',
  fieldAuthMethodLabel: 'Metode Autentikasi',
  fieldAuthMethodPlaceholder: 'Pilih metode',
  fieldScheduleLabel: 'Jadwal Siklus Payroll (Simulasi)',
  fieldSchedulePlaceholder: 'Pilih jadwal siklus',
  fieldCredentialLabel: 'Kredensial / Token Sandbox',
  fieldCredentialEditHint:
    'Kosongkan bila tetap menggunakan kredensial sandbox yang tersimpan di vault, atau isi kredensial baru untuk rotasi.',
  fieldEnvironmentLabel: 'Environment',
  environmentLockedValue: 'Sandbox',

  // Modal Putuskan Koneksi
  disconnectModalTitle: 'Putuskan koneksi sandbox ini?',
  disconnectModalDescription:
    'Status koneksi akan diubah menjadi Terputus. Data hasil pengujian sandbox tidak pernah dianggap sebagai pemotongan gaji atau instruksi investasi berhasil.',
  disconnectModalConfirm: 'Ya, Putuskan Koneksi',

  // Loading
  loadingText: 'Memuat integrasi...',

  // Pesan Sukses
  testSuccessBanner:
    'Koneksi sandbox berhasil diuji dan tersimpan. Status: Terhubung.',
  syncSuccessBannerPrefix: 'Sinkronisasi uji selesai.',

  // Pesan Validasi & Alternative/Error Flows (wf14 & mo14)
  requiredField: 'Kolom ini wajib diisi.',
  invalidHttpsUrl: 'Format alamat belum sesuai. Gunakan alamat https://.',
  af01Title: 'Sesi Berakhir',
  af01SessionExpired: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
  af01Button: 'Masuk',
  af02Title: 'Akses Ditolak',
  af02NoPermission:
    'Anda tidak memiliki kewenangan untuk mengelola integrasi perusahaan ini.',
  af02Button: 'Lihat Profil Saya',
  af03NotApproved:
    'Perusahaan Anda belum disetujui untuk uji integrasi. Persetujuan diperlukan sebelum koneksi dapat dibuat.',
  af05ProductionRejected:
    'Hanya endpoint dan kredensial sandbox yang diizinkan. Koneksi produksi ditolak.',
  af05EndpointNotSandbox: 'Endpoint bukan lingkungan sandbox.',
  af05CredentialProduction:
    'Kredensial berpola produksi ditolak. Gunakan token khusus sandbox.',
  af06TestFailed:
    'Uji koneksi gagal. Periksa endpoint dan kredensial sandbox Anda, lalu coba lagi.',
  af07VaultFailed:
    'Kredensial belum dapat disimpan dengan aman. Konfigurasi belum aktif. Silakan coba lagi.',
  af08SyncFailed:
    'Sinkronisasi gagal atau melebihi batas waktu. Silakan coba lagi.',
  af09Disconnected:
    'Koneksi terputus. Hasil payroll dan instruksi investasi tidak dianggap berhasil.',
  af10NonSandboxData:
    'Data yang diterima bukan data uji dan ditolak. Data tidak diteruskan ke proses payroll atau investasi.',
  ef01ServiceUnavailable:
    'Proses belum berhasil karena gangguan layanan. Silakan coba lagi.',
  ef02Title: 'Akses Ditolak',
  ef02CrossCompany:
    'Anda tidak memiliki akses ke integrasi perusahaan ini.',
  ef02Button: 'Kembali ke Integrasi Saya',
  readOnlyPermissionNotice:
    'Akun Anda memiliki akses lihat saja (hris_sandbox_view) untuk integrasi sandbox perusahaan ini.',
  duplicateNameError:
    'Nama integrasi ini sudah digunakan di perusahaan Anda. Gunakan nama lain.',
  notConnectedSyncError:
    'Sinkronisasi uji hanya dapat dijalankan pada koneksi sandbox berstatus Terhubung.',
} as const;
