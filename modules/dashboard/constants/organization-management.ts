import type {
  CompanyAdminDeliveryStatus,
  CompanyAdminInvitationStatus,
  CompanyAdminRole,
  CompanyAdminStatus,
} from '../types/organization-management';

export const ORGANIZATION_SETTINGS_PATH = '/organisasi';
export const ORGANIZATION_INVITATION_BASE_PATH = '/organisasi/undangan';

/** Durasi masa berlaku default undangan admin perusahaan: 7 hari (AC-3 / EF-03). */
export const ADMIN_INVITATION_TTL_DAYS = 7;
export const ADMIN_INVITATION_TTL_MS = ADMIN_INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000;

/** Field profil organisasi yang diizinkan untuk diubah admin perusahaan (wf12). */
export const EDITABLE_ORGANIZATION_PROFILE_FIELDS = [
  'businessAddress',
  'contactEmail',
  'contactPhone',
] as const;

/**
 * Daftar field master/terkunci yang tidak boleh diubah oleh admin perusahaan (AF-05).
 * Pengiriman salah satu key berikut di payload API akan ditolak secara eksplisit.
 */
export const FORBIDDEN_ORGANIZATION_PROFILE_FIELDS = [
  'legalName',
  'name',
  'registrationNumber',
  'companyCode',
  'registrationStatus',
  'programStatus',
  'isProgramActive',
  'authorizedRepresentative',
  'registeredByUserId',
  'companyEmail',
  'contactName',
] as const;

/** Pola email organisasi & calon admin. */
export const ORG_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Pola nomor telepon Indonesia: mendukung nomor kantor/landline (contoh: 0211234567, +62211234567)
 * maupun nomor ponsel (contoh: 081234567890, +6281234567890), panjang total 8-15 digit.
 */
export const ORG_PHONE_REGEX = /^(?:\+62|62|0)[1-9][0-9]{6,13}$/;

/** Normalisasi nomor telepon Indonesia (0.../62.../+62...) ke format E.164 (+62...). */
export function normalizeOrganizationPhone(rawDigits: string): string {
  const cleaned = rawDigits.replace(/[\s()-]/g, '');
  if (cleaned.startsWith('+62')) return cleaned;
  if (cleaned.startsWith('62')) return `+${cleaned}`;
  if (cleaned.startsWith('0')) return `+62${cleaned.slice(1)}`;
  return cleaned;
}

/** Mengubah nomor E.164 (+62...) menjadi format lokal Indonesia (0...) untuk tampilan UI. */
export function formatOrganizationPhoneForDisplay(phone: string): string {
  const trimmed = phone.trim();
  if (trimmed.startsWith('+62')) {
    return `0${trimmed.slice(3)}`;
  }
  return trimmed;
}

export const COMPANY_ADMIN_ROLE_LABELS: Record<CompanyAdminRole, string> = {
  primary_admin: 'Admin Utama',
  admin: 'Admin Perusahaan',
};

export const COMPANY_ADMIN_STATUS_LABELS: Record<CompanyAdminStatus, string> = {
  active: 'Aktif',
  revoked: 'Dicabut',
};

export const COMPANY_ADMIN_INVITATION_STATUS_LABELS: Record<
  CompanyAdminInvitationStatus,
  string
> = {
  pending: 'Menunggu',
  accepted: 'Diterima',
  expired: 'Kedaluwarsa',
  revoked: 'Dibatalkan',
};

export const COMPANY_ADMIN_DELIVERY_STATUS_LABELS: Record<
  CompanyAdminDeliveryStatus,
  string
> = {
  pending: 'Menunggu Pengiriman',
  sent: 'Terkirim',
  failed: 'Gagal Terkirim',
};

export const AUDIT_ACTIONS = {
  PROFILE_UPDATED: 'company.profile.updated',
  PROFILE_FORBIDDEN_FIELD_ATTEMPT: 'company.profile.forbidden_field_attempt',
  ADMIN_INVITED: 'company.admin.invited',
  ADMIN_INVITATION_RESENT: 'company.admin.invitation_resent',
  ADMIN_INVITATION_REVOKED: 'company.admin.invitation_revoked',
  ADMIN_INVITATION_ACCEPTED: 'company.admin.invitation_accepted',
  ADMIN_ASSIGNED: 'company.admin.assigned',
  ADMIN_REVOKED: 'company.admin.revoked',
} as const;

export const ORGANIZATION_COPY = {
  pageTitle: 'Pengaturan Organisasi',
  pageSubtitle: 'Kelola profil organisasi dan admin perusahaan Anda.',
  editProfileTitle: 'Ubah Profil Organisasi',
  editProfileSubtitle: 'Ubah data yang diizinkan, lalu simpan.',
  inviteAdminTitle: 'Undang Admin Perusahaan',
  inviteAdminSubtitle: 'Calon admin akan menerima undangan yang memiliki masa berlaku.',
  loadingText: 'Memuat data organisasi...',
  savingText: 'Menyimpan...',
  invitingText: 'Mengirim Undangan...',
  emptyOtherAdmins:
    'Belum ada admin lain. Undang admin untuk membantu mengelola program.',
  lockedFieldHint: 'Data ini tidak dapat diubah.',
  invitationExpiryNote: 'Undangan memiliki masa berlaku dan dapat kedaluwarsa.',

  // Sukses
  profileUpdateSuccess: 'Profil organisasi berhasil diperbarui.',
  invitationCreatedSuccess:
    'Undangan admin berhasil dibuat. Undangan memiliki masa berlaku.',
  invitationResentSuccess:
    'Undangan admin berhasil dikirim ulang dengan masa berlaku baru.',
  invitationRevokedSuccess: 'Undangan admin berhasil dibatalkan.',
  invitationAcceptedSuccess:
    'Undangan berhasil diterima. Anda kini berwenang mengelola organisasi ini.',
  adminAssignedSuccess: 'Admin perusahaan berhasil ditetapkan.',
  adminRevokedSuccess: 'Kewenangan admin perusahaan berhasil dicabut.',

  // AF-01..AF-05 & Validasi (selaras wf12)
  af01SessionExpired: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
  af02NonAdminForbidden:
    'Pengaturan organisasi hanya dapat dibuka oleh admin perusahaan yang aktif.',
  af03CrossOrgForbidden:
    'Anda tidak memiliki kewenangan atas organisasi ini. Anda hanya dapat mengelola organisasi Anda sendiri.',
  af04Required: 'Kolom ini wajib diisi.',
  af04EmailFormat: 'Format belum sesuai. Contoh email: nama@perusahaan.co.id.',
  af04PhoneFormat:
    'Format belum sesuai. Contoh nomor telepon: 0211234567 atau 081234567890.',
  af04NameMin: 'Nama lengkap minimal 2 karakter.',
  af04TooLong: 'Panjang teks melebihi batas maksimum.',
  af04ValidationSummary: 'Periksa kembali data yang Anda masukkan.',
  af05ForbiddenFieldEdit:
    'Perubahan pada data ini tidak diizinkan. Data organisasi tidak berubah.',
  emailAlreadyUsed:
    'Email kontak ini sudah digunakan oleh perusahaan lain. Gunakan email resmi perusahaan Anda.',
  alreadyActiveAdmin:
    'Pengguna dengan email ini sudah terdaftar sebagai admin aktif pada organisasi Anda.',
  invitationAlreadyPending:
    'Undangan aktif untuk email ini sudah ada. Anda dapat mengirim ulang atau membatalkan undangan sebelumnya.',
  forbiddenRoleAssignment:
    'Hanya Admin Utama yang dapat menetapkan atau mengubah peran Admin Utama.',

  // EF-01..EF-03 (selaras wf12)
  ef01ServiceError:
    'Proses belum berhasil karena gangguan layanan. Perubahan Anda belum tersimpan. Silakan coba lagi.',
  ef02DeliveryFailed:
    'Undangan sudah dibuat, tetapi pengiriman belum berhasil. Kami belum dapat memastikan undangan diterima calon admin.',
  ef03InvitationExpired:
    'Undangan ini sudah kedaluwarsa. Minta admin perusahaan Anda membuat undangan baru.',

  // Penetapan & Pencabutan Admin
  invitationNotFound: 'Undangan admin tidak ditemukan atau sudah tidak berlaku.',
  invitationRevoked:
    'Undangan ini telah dibatalkan oleh admin perusahaan. Minta undangan baru jika masih diperlukan.',
  invitationAlreadyAccepted: 'Undangan ini sudah pernah digunakan sebelumnya.',
  invitationNotResendable: 'Undangan ini sudah diterima dan tidak dapat dikirim ulang.',
  invitationNotRevokable:
    'Hanya undangan yang masih menunggu yang dapat dibatalkan.',
  invitationEmailMismatch:
    'Undangan ini ditujukan untuk alamat email yang berbeda dengan akun Anda saat ini.',
  accountIneligibleForAdmin:
    'Akun Anda harus aktif dan terverifikasi untuk menerima kewenangan admin perusahaan.',
  targetUserNotFound: 'Akun pengguna target tidak ditemukan.',
  targetUserIneligible:
    'Pengguna target harus memiliki akun Admin Perusahaan yang aktif dan terverifikasi.',
  adminNotFound: 'Data admin perusahaan tidak ditemukan pada organisasi ini.',
  adminAlreadyRevoked: 'Kewenangan admin ini sudah dicabut sebelumnya.',
  lastActiveAdminProtected:
    'Kewenangan tidak dapat dicabut karena organisasi harus memiliki minimal satu admin aktif.',
  forbiddenRevokePrimary:
    'Anda tidak memiliki kewenangan untuk mencabut Admin Utama organisasi.',
} as const;
