import type {
  ActivityPeriodValue,
  ActivityTab,
  ActivityTypeFilter,
  PrivacySettingKey,
} from '../types/security';

export const SECURITY_PATH = '/keamanan';
export const ACTIVITY_PATH = '/aktivitas';

export const ACTIVITY_PAGE_SIZE = 10;

/** Nama event audit PB-25 (namespace `auth.*` & `privacy.*`). */
export const SECURITY_AUDIT_ACTIONS = {
  loginSucceeded: 'auth.login.succeeded',
  loginFailed: 'auth.login.failed',
  passwordChanged: 'auth.password.changed',
  passwordChangeFailed: 'auth.password.change_failed',
  privacyUpdated: 'privacy.settings.updated',
  auditAccessDenied: 'auth.audit.access_denied',
} as const;

export const ACTIVITY_TABS: ReadonlyArray<{ value: ActivityTab; label: string }> = [
  { value: 'me', label: 'Aktivitas Saya' },
  { value: 'audit', label: 'Audit Sistem' },
];

export const ACTIVITY_TYPE_OPTIONS: ReadonlyArray<{ value: ActivityTypeFilter; label: string }> = [
  { value: 'all', label: 'Semua jenis' },
  { value: 'security', label: 'Keamanan & Login' },
  { value: 'consent', label: 'Persetujuan' },
  { value: 'instruction', label: 'Instruksi' },
  { value: 'configuration', label: 'Konfigurasi' },
  { value: 'denied', label: 'Akses ditolak' },
];

export const ACTIVITY_PERIOD_OPTIONS: ReadonlyArray<{ value: ActivityPeriodValue; label: string }> = [
  { value: '30', label: '30 hari terakhir' },
  { value: '7', label: '7 hari terakhir' },
  { value: '1', label: 'Hari ini' },
  { value: '90', label: '90 hari terakhir' },
];

/** Label ramah pengguna per kode aksi audit. Aksi tak dikenal memakai label kategori. */
export const AUDIT_ACTION_LABELS: Record<string, string> = {
  'auth.login.succeeded': 'Masuk ke akun',
  'auth.login.failed': 'Percobaan masuk gagal',
  'auth.password.changed': 'Kata sandi diubah',
  'auth.password.change_failed': 'Ubah kata sandi gagal',
  'auth.audit.access_denied': 'Akses ditolak',
  'auth.otp.issued': 'Kode OTP dikirim',
  'auth.otp.delivery_failed': 'Pengiriman OTP gagal',
  'auth.otp.verified': 'Kontak diverifikasi (OTP)',
  'auth.otp.verify_failed': 'Verifikasi OTP gagal',
  'auth.otp.locked': 'OTP dikunci (batas percobaan)',
  'auth.kyc.submitted': 'Pengajuan KYC dikirim',
  'auth.kyc.resubmitted': 'Pengajuan ulang KYC dikirim',
  'auth.kyc.status_updated': 'Status KYC diperbarui mitra',
  'auth.kyc.partner_unavailable': 'Mitra KYC tidak dapat dihubungi',
  'auth.kyc.callback_quarantined': 'Callback KYC tidak valid dikarantina',
  'auth.kyc.access_denied': 'Akses halaman KYC ditolak',
  'privacy.settings.updated': 'Preferensi privasi diubah',
  'investment.consent.recorded': 'Persetujuan diberikan',
  'investment.consent.updated': 'Persetujuan diperbarui',
  'investment.consent.revoked': 'Persetujuan dicabut',
  'investment.instruction.created': 'Instruksi dibuat',
  'investment.instruction.updated': 'Instruksi diubah',
  'investment.instruction.paused': 'Instruksi dijeda',
  'investment.instruction.resumed': 'Instruksi dilanjutkan',
  'investment.instruction.canceled': 'Instruksi dibatalkan',
  'investment.investor_account.requested': 'Pengajuan akun investor dikirim',
  'investment.investor_account.activated': 'Akun investor diaktifkan mitra',
  'investment.investor_account.status_updated': 'Status akun investor diperbarui',
  'investment.investor_account.ownership_conflict': 'Pengaitan akun investor ditolak (konflik kepemilikan)',
  'investment.investor_account.partner_unavailable': 'Mitra akun investor tidak dapat dihubungi',
  'investment.investor_account.invalid_response': 'Respons mitra akun investor tidak valid',
  'investment.investor_account.access_denied': 'Akses akun investor ditolak',
  'investment.order.created': 'Pesanan pembelian RDPU dibuat',
  'investment.order.settlement_simulated': 'Settlement pesanan investasi disimulasikan',
  'investment.order.prerequisite_denied': 'Pemesanan ditolak (prasyarat belum terpenuhi)',
  'investment.order.access_denied': 'Akses pesanan investasi ditolak',
  'company.registration.auto_verified': 'Pendaftaran perusahaan diverifikasi otomatis',
  'employee.membership.auto_linked': 'Kepesertaan karyawan ditautkan ke organisasi demo',
  'company.profile.updated': 'Konfigurasi perusahaan diubah',
  'company.profile.forbidden_field_attempt': 'Akses ditolak',
  'company.admin.invited': 'Admin perusahaan diundang',
  'company.admin.assigned': 'Admin perusahaan ditetapkan',
  'company.admin.revoked': 'Admin perusahaan dicabut',
  'company.invitation.created': 'Undangan peserta dibuat',
  'company.invitation.revoked': 'Undangan peserta dicabut',
  'company.participant.deactivated': 'Peserta dinonaktifkan',
  'hris.sandbox.configured': 'Integrasi HRIS dikonfigurasi',
  'hris.sandbox.updated': 'Integrasi HRIS diperbarui',
  'hris.sandbox.disconnected': 'Integrasi HRIS diputus',
  'payroll.cycle.executed': 'Siklus investasi payroll diproses (sandbox)',
  'payroll.cycle.validated': 'Validasi ulang kontribusi payroll',
  'payroll.cycle.duplicate_prevented': 'Duplikasi siklus payroll dicegah',
  'payroll.cycle.access_denied': 'Akses siklus payroll ditolak',
  'payroll.settlement.disbursed': 'Penyaluran & penyelesaian dana payroll diproses',
  'payroll.settlement.checked': 'Pemeriksaan ulang status penyelesaian dana payroll',
  'payroll.settlement.discrepancy_held': 'Ketidaksesuaian penyelesaian dana ditahan untuk pemeriksaan',
  'payroll.settlement.failed': 'Penyaluran dana payroll gagal',
  'payroll.settlement.access_denied': 'Akses penyelesaian dana payroll ditolak',
  'payment.bank_account.submitted': 'Pengajuan rekening bank utama dikirim',
  'payment.bank_account.verified': 'Rekening bank utama diverifikasi',
  'payment.bank_account.replaced': 'Rekening bank utama diganti',
  'payment.incident.captured': 'Insiden transaksi gagal/selisih dicatat',
  'payment.incident.access_denied': 'Akses detail insiden transaksi ditolak',
  'payment.refund.requested': 'Permintaan pembatalan/refund diajukan',
  'payment.refund.status_updated': 'Status permintaan refund diperbarui',
  'payment.refund.ineligible_denied': 'Permintaan refund ditolak (tidak memenuhi syarat)',
  'payment.reconciliation.batch_run': 'Batch rekonsiliasi transaksi dijalankan',
  'payment.reconciliation.batch_incomplete': 'Rekonsiliasi ditandai tidak lengkap (timeout penyedia)',
  'payment.reconciliation.retry_executed': 'Tindak lanjut jalankan ulang transaksi (retry)',
  'payment.reconciliation.refund_marked': 'Tindak lanjut pengembalian dana (refund) ditandai',
  'payment.reconciliation.manually_resolved': 'Selisih rekonsiliasi diselesaikan secara manual',
  'payment.reconciliation.access_denied': 'Akses operasional rekonsiliasi ditolak',
  'notifications.preference.updated': 'Preferensi notifikasi diubah',
  'dashboard.sonar.preference_updated': 'Preferensi pengingat diubah',
};

export const AUDIT_CATEGORY_LABELS: Record<string, string> = {
  SECURITY: 'Aktivitas keamanan',
  PRIVACY: 'Perubahan privasi',
  CONSENT: 'Aktivitas persetujuan',
  INSTRUCTION: 'Perubahan instruksi',
  ORGANIZATION: 'Konfigurasi organisasi',
  INTEGRATION: 'Konfigurasi integrasi',
  DATA_ACCESS: 'Akses data',
  GENERAL: 'Aktivitas akun',
};

export const AUDIT_ENTITY_LABELS: Record<string, string> = {
  user_account: 'Akun Pengguna',
  user_session: 'Sesi Masuk',
  user_privacy_security_setting: 'Pengaturan Privasi',
  investment_program_consent: 'Program Investasi',
  investment_instruction: 'Instruksi Berkala',
  company: 'Perusahaan',
  company_profile: 'Organisasi',
  company_admin: 'Admin Perusahaan',
  company_admin_invitation: 'Undangan Admin',
  company_invitation: 'Undangan Peserta',
  employee_profile: 'Profil Karyawan',
  hris_payroll_integration: 'Integrasi HRIS',
  hris_payroll_sync_run: 'Sinkronisasi HRIS',
  financial_goal: 'Orca Goals',
  portfolio_summary: 'Portofolio',
  investment_transaction: 'Transaksi',
  user_notification: 'Notifikasi',
  orca_pod: 'Orca Pod',
  orca_sonar: 'Orca Sonar',
  otp_verification: 'Verifikasi OTP',
  kyc_verification: 'Verifikasi KYC',
  investor_account_request: 'Pengajuan Akun Investor',
  partner_account_link: 'Akun Investor (SID)',
  investment_order: 'Pesanan Investasi',
  user_bank_account: 'Rekening Bank Utama',
  payroll_cycle_batch: 'Batch Siklus Payroll',
  payroll_cycle_contribution: 'Kontribusi Payroll',
  payroll_fund_settlement: 'Penyelesaian Dana Payroll',
  failed_transaction_incident: 'Insiden Transaksi Gagal',
  transaction_cancellation_refund_request: 'Permintaan Pembatalan / Refund',
  reconciliation_batch: 'Batch Rekonsiliasi',
  reconciliation_item: 'Item Rekonsiliasi',
  audit_log: 'Catatan Audit',
};

export const PRIVACY_SETTING_FIELDS: ReadonlyArray<{
  key: PrivacySettingKey;
  title: string;
  description: string;
}> = [
  {
    key: 'shareAggregateDataEnabled',
    title: 'Berbagi data agregat anonim',
    description:
      'Izinkan data Anda disertakan dalam statistik program berbentuk agregat tanpa identitas. Perusahaan tidak pernah melihat saldo atau transaksi individu Anda.',
  },
  {
    key: 'maskBalancesByDefault',
    title: 'Samarkan nilai saldo secara bawaan',
    description: 'Nilai saldo dan portofolio disembunyikan sampai Anda memilih untuk menampilkannya.',
  },
  {
    key: 'securityLoginAlertEnabled',
    title: 'Peringatan aktivitas masuk',
    description: 'Terima pemberitahuan setiap kali ada sesi masuk baru pada akun Anda.',
  },
  {
    key: 'recordSessionMetadata',
    title: 'Catat informasi perangkat',
    description:
      'Simpan alamat IP dan jenis perangkat pada catatan aktivitas untuk membantu menelusuri akses mencurigakan.',
  },
];

/** Microcopy baku Bahasa Indonesia (sapaan "Anda") sesuai wf25 & mo25. */
export const SECURITY_COPY = {
  securityTitle: 'Keamanan & Privasi',
  securitySubtitle: 'Kelola kata sandi dan preferensi privasi akun Anda.',
  securityBreadcrumb: 'Dashboard › Keamanan & Privasi',
  passwordCardTitle: 'Ubah Kata Sandi',
  passwordCardDescription:
    'Masukkan kata sandi saat ini, lalu buat kata sandi baru. Semua sesi di perangkat lain akan diakhiri.',
  currentPasswordLabel: 'Kata Sandi Saat Ini',
  newPasswordLabel: 'Kata Sandi Baru',
  confirmPasswordLabel: 'Konfirmasi Kata Sandi Baru',
  passwordHint: 'Minimal 8 karakter, mengandung huruf dan angka.',
  savePasswordButton: 'Simpan Kata Sandi',
  savingPasswordButton: 'Menyimpan...',
  passwordChanged: 'Kata sandi berhasil diperbarui. Sesi di perangkat lain telah diakhiri.',
  lastPasswordChangedPrefix: 'Terakhir diubah:',
  lastPasswordNever: 'Belum pernah diubah sejak pendaftaran.',
  privacyCardTitle: 'Preferensi Privasi',
  privacyCardDescription:
    'Atur bagaimana data Anda digunakan. Data pribadi yang tidak diperlukan tidak pernah diminta atau ditampilkan.',
  savePrivacyButton: 'Simpan Preferensi',
  savingPrivacyButton: 'Menyimpan...',
  privacySaved: 'Preferensi privasi berhasil disimpan.',
  privacyUnchanged: 'Tidak ada perubahan preferensi untuk disimpan.',
  activityLinkTitle: 'Aktivitas Akun',
  activityLinkDescription: 'Lihat riwayat aktivitas penting akun Anda.',
  activityLinkButton: 'Lihat Aktivitas',

  activityTitle: 'Aktivitas Akun',
  activitySubtitle: 'Lihat riwayat aktivitas penting sesuai hak akses Anda.',
  activityBreadcrumb: 'Dashboard › Aktivitas',
  infoBanner:
    'Kata sandi, token, dan data rahasia tidak pernah ditampilkan. Catatan bersifat hanya-baca.',
  typeLabel: 'Jenis Aktivitas',
  periodLabel: 'Periode',
  colTime: 'Waktu',
  colType: 'Jenis Aktivitas',
  colObject: 'Objek',
  colResult: 'Hasil',
  resultSuccess: 'Berhasil',
  resultDenied: 'Ditolak',
  resultFailed: 'Gagal',
  actorPrefix: 'Aktor:',
  loading: 'Memuat catatan aktivitas...',
  emptyTitle: 'Belum Ada Aktivitas',
  emptyMessage: 'Belum ada aktivitas pada periode ini. Pilih periode lain untuk melihat catatan.',
  emptyAction: 'Pilih Periode Lain',
  loadSuccess: 'Menampilkan catatan aktivitas yang sesuai hak akses Anda.',
  maskedNote: 'Sebagian data sensitif disamarkan demi keamanan.',
  partialScope: 'Sebagian catatan tidak ditampilkan karena di luar kewenangan Anda.',
  prevButton: 'Sebelumnya',
  nextButton: 'Berikutnya',
  loadMoreButton: 'Muat Lebih Banyak',
  showingPrefix: 'Menampilkan',
  retryButton: 'Coba Lagi',

  // AF-01..AF-05
  sessionExpiredTitle: 'Sesi Anda Berakhir',
  sessionExpiredMessage: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
  sessionExpiredAction: 'Masuk ke Akun',
  forbiddenTitle: 'Akses Dibatasi',
  forbiddenMessage:
    'Anda tidak memiliki izin untuk membuka halaman ini. Percobaan akses ini telah dicatat.',
  forbiddenAction: 'Kembali ke Dashboard',
  invalidChange:
    'Perubahan tidak valid dan tidak disimpan. Periksa kembali data Anda lalu coba lagi.',
  auditUnavailable:
    'Perubahan belum dapat disimpan karena pencatatan aktivitas belum tersedia. Silakan coba lagi.',
  loadFailed: 'Catatan aktivitas belum dapat dimuat. Silakan coba lagi.',

  // Validasi
  required: 'Kolom ini wajib diisi.',
  currentPasswordWrong: 'Kata sandi saat ini tidak sesuai.',
  passwordTooShort: 'Kata sandi minimal 8 karakter.',
  passwordTooLong: 'Kata sandi maksimal 72 karakter.',
  passwordComposition: 'Kata sandi harus mengandung huruf dan angka.',
  passwordSameAsOld: 'Kata sandi baru harus berbeda dari kata sandi saat ini.',
  passwordMismatch: 'Konfirmasi kata sandi tidak sama.',
} as const;
