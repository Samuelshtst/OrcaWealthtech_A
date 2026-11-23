import { z } from 'zod';
import {
  FORBIDDEN_ORGANIZATION_PROFILE_FIELDS,
  ORG_EMAIL_REGEX,
  ORG_PHONE_REGEX,
  ORGANIZATION_COPY as C,
  normalizeOrganizationPhone,
} from '../constants/organization-management';
import {
  COMPANY_ADMIN_ROLES,
  type InviteAdminFieldErrors,
  type InviteAdminFieldName,
  type OrganizationProfileFieldErrors,
  type OrganizationProfileFieldName,
} from '../types/organization-management';

const FORBIDDEN_FIELD_SET = new Set<string>(FORBIDDEN_ORGANIZATION_PROFILE_FIELDS);

export const organizationQuerySchema = z.object({
  companyId: z.string().trim().min(1).max(128).optional(),
  orgId: z.string().trim().min(1).max(128).optional(),
});

export type OrganizationQueryInput = z.infer<typeof organizationQuerySchema>;

/**
 * Mendeteksi upaya perubahan field master/terkunci yang tidak boleh diedit admin (AF-05).
 * Harus dipanggil pada payload mentah sebelum parsing agar permintaan ditolak tegas.
 */
export function detectForbiddenOrganizationFields(payload: unknown): string[] {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return [];
  }

  const forbiddenFound: string[] = [];
  for (const [key, value] of Object.entries(payload as Record<string, unknown>)) {
    if (value !== undefined && FORBIDDEN_FIELD_SET.has(key)) {
      forbiddenFound.push(key);
    }
  }
  return forbiddenFound;
}

/**
 * Validasi pembaruan profil organisasi PB-12 (Main Flow 4.2, AF-04, AF-05).
 * `.strict()` memastikan field tambahan di luar daftar izin tidak pernah lolos diam-diam.
 */
export const updateOrganizationProfileSchema = z
  .object({
    companyId: z.string().trim().uuid('ID organisasi tidak valid.').optional(),
    businessAddress: z
      .string({ error: C.af04Required })
      .trim()
      .min(1, C.af04Required)
      .max(500, C.af04TooLong),
    contactEmail: z
      .string({ error: C.af04Required })
      .trim()
      .toLowerCase()
      .min(1, C.af04Required)
      .max(254, C.af04EmailFormat)
      .refine((val) => ORG_EMAIL_REGEX.test(val), C.af04EmailFormat)
      .pipe(z.email(C.af04EmailFormat)),
    contactPhone: z
      .string({ error: C.af04Required })
      .trim()
      .min(1, C.af04Required)
      .transform((val) => val.replace(/[\s()-]/g, ''))
      .refine((val) => ORG_PHONE_REGEX.test(val), C.af04PhoneFormat)
      .transform(normalizeOrganizationPhone),
  })
  .strict();

export type UpdateOrganizationProfileInput = z.output<
  typeof updateOrganizationProfileSchema
>;

/** Validasi pengiriman undangan admin perusahaan baru (Main Flow 4.3, AF-04, AF-06). */
export const inviteCompanyAdminSchema = z.object({
  companyId: z.string().trim().uuid('ID organisasi tidak valid.').optional(),
  inviteeName: z
    .string({ error: C.af04Required })
    .trim()
    .min(1, C.af04Required)
    .min(2, C.af04NameMin)
    .max(120, C.af04TooLong),
  inviteeEmail: z
    .string({ error: C.af04Required })
    .trim()
    .toLowerCase()
    .min(1, C.af04Required)
    .max(254, C.af04EmailFormat)
    .refine((val) => ORG_EMAIL_REGEX.test(val), C.af04EmailFormat)
    .pipe(z.email(C.af04EmailFormat)),
  adminRole: z.enum(COMPANY_ADMIN_ROLES).default('admin'),
});

export type InviteCompanyAdminInput = z.output<typeof inviteCompanyAdminSchema>;

/** Validasi kirim ulang undangan admin yang gagal terkirim atau kedaluwarsa (EF-02 / EF-03). */
export const resendAdminInvitationSchema = z.object({
  companyId: z.string().trim().uuid('ID organisasi tidak valid.').optional(),
  invitationId: z
    .string({ error: C.af04Required })
    .trim()
    .uuid('ID undangan tidak valid.'),
});

export type ResendAdminInvitationInput = z.output<typeof resendAdminInvitationSchema>;

/** Validasi pembatalan undangan admin yang masih menunggu. */
export const revokeAdminInvitationSchema = z.object({
  companyId: z.string().trim().uuid('ID organisasi tidak valid.').optional(),
  invitationId: z
    .string({ error: C.af04Required })
    .trim()
    .uuid('ID undangan tidak valid.'),
});

export type RevokeAdminInvitationInput = z.output<typeof revokeAdminInvitationSchema>;

/** Validasi penerimaan undangan admin melalui token unik berbatas waktu (EF-03). */
export const acceptAdminInvitationSchema = z.object({
  token: z
    .string({ error: C.af04Required })
    .trim()
    .min(32, C.invitationNotFound)
    .max(256, C.invitationNotFound),
});

export type AcceptAdminInvitationInput = z.output<typeof acceptAdminInvitationSchema>;

/** Validasi penetapan admin perusahaan langsung untuk akun terverifikasi. */
export const assignCompanyAdminSchema = z.object({
  companyId: z.string().trim().uuid('ID organisasi tidak valid.').optional(),
  targetUserId: z
    .string({ error: C.af04Required })
    .trim()
    .uuid('ID pengguna target tidak valid.'),
  adminRole: z.enum(COMPANY_ADMIN_ROLES).default('admin'),
});

export type AssignCompanyAdminInput = z.output<typeof assignCompanyAdminSchema>;

/** Validasi pencabutan kewenangan admin perusahaan. */
export const revokeCompanyAdminSchema = z.object({
  companyId: z.string().trim().uuid('ID organisasi tidak valid.').optional(),
  companyAdminId: z
    .string({ error: C.af04Required })
    .trim()
    .uuid('ID admin perusahaan tidak valid.'),
  reason: z
    .string()
    .trim()
    .max(300, C.af04TooLong)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export type RevokeCompanyAdminInput = z.output<typeof revokeCompanyAdminSchema>;

const PROFILE_FIELD_SET = new Set<OrganizationProfileFieldName>([
  'businessAddress',
  'contactEmail',
  'contactPhone',
]);

export function toOrganizationProfileFieldErrors(
  error: z.ZodError
): OrganizationProfileFieldErrors {
  const result: OrganizationProfileFieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as OrganizationProfileFieldName | undefined;
    if (key && PROFILE_FIELD_SET.has(key) && !(key in result)) {
      result[key] = issue.message;
    }
  }
  return result;
}

const INVITE_FIELD_SET = new Set<InviteAdminFieldName>([
  'inviteeName',
  'inviteeEmail',
  'adminRole',
]);

export function toInviteAdminFieldErrors(error: z.ZodError): InviteAdminFieldErrors {
  const result: InviteAdminFieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as InviteAdminFieldName | undefined;
    if (key && INVITE_FIELD_SET.has(key) && !(key in result)) {
      result[key] = issue.message;
    }
  }
  return result;
}
