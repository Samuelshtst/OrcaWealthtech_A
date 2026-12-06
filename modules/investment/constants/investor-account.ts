import type { InvestorAccountLinkMode, InvestorAccountStatus } from '../types/investor-account';

export const INVESTOR_ACCOUNT_PATH = '/akun-investor';
export const INVESTOR_ACCOUNT_CONSENT_VERSION = '2026-12-investor-account-v1';

/** Kode aksi audit PB-28 (PB-25 append-only, tanpa SID mentah atau kredensial mitra). */
export const INVESTOR_ACCOUNT_AUDIT_ACTIONS = {
  requested: 'investment.investor_account.requested',
  activated: 'investment.investor_account.activated',
  statusUpdated: 'investment.investor_account.status_updated',
  ownershipConflict: 'investment.investor_account.ownership_conflict',
  partnerUnavailable: 'investment.investor_account.partner_unavailable',
  invalidResponse: 'investment.investor_account.invalid_response',
  accessDenied: 'investment.investor_account.access_denied',
} as const;

export const INVESTOR_ACCOUNT_STATUS_META: Record<
  InvestorAccountStatus,
  {
    badgeLabel: string;
    badgeVariant: 'muted' | 'warning' | 'success' | 'error' | 'info';
  }
> = {
  NOT_STARTED: {
    badgeLabel: 'Belum Dimulai',
    badgeVariant: 'muted',
  },
  PENDING: {
    badgeLabel: 'Menunggu',
    badgeVariant: 'warning',
  },
  ACTIVE: {
    badgeLabel: 'Aktif',
    badgeVariant: 'success',
  },
  NEEDS_ACTION: {
    badgeLabel: 'Perlu Tindak Lanjut',
    badgeVariant: 'warning',
  },
  REJECTED: {
    badgeLabel: 'Ditolak',
    badgeVariant: 'error',
  },
  ERROR: {
    badgeLabel: 'Gangguan Teknis',
    badgeVariant: 'warning',
  },
};

export const INVESTOR_ACCOUNT_LINK_MODE_LABELS: Record<
  InvestorAccountLinkMode,
  {
    title: string;
    description: string;
    submitLabel: string;
    consentVerb: string;
  }
> = {
  OPEN_NEW: {
    title: 'Buka akun investor baru',
    description: 'Mitra membuatkan akun investor (SID) baru untuk Anda berdasarkan data KYC terverifikasi.',
    submitLabel: 'Ajukan Pembukaan Akun',
    consentVerb: 'pembukaan',
  },
  LINK_EXISTING: {
    title: 'Kaitkan akun yang sudah ada',
    description: 'Hubungkan akun investor / SID yang sudah Anda miliki pada mitra berwenang.',
    submitLabel: 'Ajukan Pengaitan Akun',
    consentVerb: 'pengaitan',
  },
};

/** Microcopy baku Bahasa Indonesia (sapaan "Anda") selaras wf28 & mo28. */
export const INVESTOR_ACCOUNT_COPY = {
  pageTitle: 'Akun Investor',
  breadcrumbRoot: 'Investasi',
  breadcrumbCurrent: 'Akun Investor',
  simulationNotice: 'Mode simulasi: ini bukan akun investor sungguhan pada mitra.',
  activeSimulationBanner: 'Akun simulasi, bukan akun aktif pada mitra sungguhan.',
  stepLabels: ['Syarat KYC', 'Pilih Alur', 'Status'] as const,

  // Pilih Alur & Persetujuan
  chooseHeading: 'Pilih Alur dan Setujui',
  chooseIntroPrefix: 'Akun investor dibuka atau dikaitkan melalui',
  chooseIntroSuffix: 'Pilih alur dan setujui pemrosesan data Anda.',
  partnerSelectLabel: 'Mitra Manajer Investasi / APERD',
  flowLegend: 'Pilih alur',
  unsupportedFlowNote: 'Alur ini belum didukung oleh mitra yang dipilih.',
  sidInputLabel: 'Nomor SID / Referensi Akun Investor Eksisting',
  sidInputPlaceholder: 'Contoh: IDD250395004821 atau SID-2026-4821',
  sidInputHelper: 'Masukkan 8–24 karakter alfanumerik (huruf, angka, atau tanda hubung) sesuai catatan mitra.',
  sidRequiredError: 'Masukkan nomor SID atau referensi akun investor yang akan dikaitkan.',
  sidFormatError: 'Format nomor SID/referensi tidak valid. Gunakan 8–24 karakter huruf, angka, atau tanda hubung.',
  sentDataHeading: 'Data yang dikirim ke mitra',
  sentDataPrivacyNote:
    'Data diambil dari verifikasi KYC Anda. Hanya data yang diperlukan mitra yang dikirim.',
  consentRequiredError:
    'Centang persetujuan untuk melanjutkan. Data Anda belum dikirim ke mitra.',
  sendingLabel: 'Mengirim Pengajuan...',
  backButton: 'Kembali',
  duplicatePendingNote: 'Permintaan Anda sudah tercatat. Mohon tunggu, jangan kirim ulang.',

  // Prasyarat KYC (A) & Data Tidak Sesuai (B)
  kycBlockedTitle: 'KYC Anda belum memenuhi syarat',
  kycBlockedDescription:
    'KYC Anda belum memenuhi syarat. Selesaikan verifikasi KYC terlebih dahulu untuk membuka atau mengaitkan akun investor.',
  kycBlockedCta: 'Selesaikan KYC',
  dataMismatchTitle: 'Data Perlu Diperbaiki',
  dataMismatchBanner:
    'Data profil belum sesuai dengan data KYC. Perbarui data profil lalu ajukan kembali.',
  dataMismatchNote: 'Pengajuan dapat dilanjutkan setelah data sesuai.',
  updateProfileCta: 'Perbarui Data Profil',

  // Status & Profil Investasi
  loadingStatus: 'Memuat status akun investor...',
  emptyTitle: 'Belum ada pengajuan akun investor',
  emptyDescription:
    'Buka akun baru atau kaitkan akun yang sudah ada untuk menggunakan fitur investasi.',
  startRequestButton: 'Mulai Pengajuan',
  profileHeading: 'Profil Investasi',
  requestStatusHeading: 'Status Pengajuan',
  pendingSummary: (partnerName: string) =>
    `Menunggu proses dari ${partnerName}. Akun investor belum aktif dan belum dapat dipakai untuk transaksi.`,
  activeSummary: (partnerName: string, maskedRef: string) =>
    `Akun investor terhubung dengan ${partnerName}. Referensi akun: ${maskedRef}.`,
  needsActionSummary: (reason?: string | null) =>
    `Mitra memerlukan tindak lanjut: ${reason || 'lengkapi persyaratan yang diminta mitra.'} Akun investor belum aktif.`,
  rejectedSummary:
    'Pengajuan tidak dapat dilanjutkan oleh mitra. Akun investor belum aktif.',
  ownershipConflictBanner:
    'Akun investor tidak dapat dikaitkan karena data tidak cocok atau sudah terhubung ke akun lain. Hubungi bantuan.',
  timeoutBanner:
    'Layanan mitra belum dapat dihubungi. Akun investor belum dibuka atau dikaitkan. Silakan coba lagi nanti.',
  invalidResponseBanner:
    'Pembaruan dari mitra tidak dapat diverifikasi dan belum kami gunakan. Akun investor belum aktif.',
  resubmitNotAllowedNote: 'Pengajuan ulang belum tersedia untuk status ini.',

  // CTA
  reloadStatusButton: 'Muat Ulang Status',
  reloadingStatusButton: 'Memperbarui...',
  completeRequirementButton: 'Lengkapi Persyaratan',
  resubmitButton: 'Ajukan Ulang',
  helpButton: 'Hubungi Bantuan',
  retryButton: 'Coba Lagi',
  goToOrderButton: 'Lanjut Pesan Produk RDPU',
  goToDashboardButton: 'Ke Dashboard',

  // Proteksi Akses (AC-5 & Peran)
  forbiddenTitle: 'Akses ditolak',
  forbiddenMessage: 'Anda tidak memiliki akses ke akun investor ini.',
  forbiddenBackCta: 'Kembali ke Akun Investor',
  roleNotAllowedTitle: 'Akun Investor Tidak Berlaku untuk Peran Ini',
  roleNotAllowedMessage:
    'Pembukaan dan pengaitan akun investor pribadi hanya berlaku untuk akun Karyawan dan Customer Individu.',
} as const;

/** Menyamarkan nomor SID / referensi akun investor (contoh: INV-****4821 atau SID ••••4821). */
export function maskInvestorAccountRef(rawRef: string, prefix: 'INV' | 'SID' = 'INV'): string {
  const cleaned = rawRef.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const tail = cleaned.slice(-4) || '0000';
  if (prefix === 'SID') {
    return `SID ••••${tail}`;
  }
  return `INV-****${tail}`;
}
