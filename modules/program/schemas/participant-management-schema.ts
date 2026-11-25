import { z } from 'zod';
import {
  EMPLOYEE_NUMBER_REGEX,
  INVITATION_EXPIRY_DAY_OPTIONS,
  MAX_INVITATION_USES,
  PARTICIPANT_COPY as C,
  PARTICIPANT_EMAIL_REGEX,
} from '../constants/participant-management';
import type {
  CreateEmployeeInvitationFieldErrors,
  CreateEmployeeInvitationFieldName,
} from '../types/participant-management';

const ALLOWED_EXPIRY_DAYS = new Set<number>(INVITATION_EXPIRY_DAY_OPTIONS);

function optionalTrimmedString(maxLen: number, minLen = 2, label = 'Kolom') {
  return z
    .preprocess(
      (value) => {
        if (typeof value !== 'string') return undefined;
        const trimmed = value.trim();
        return trimmed.length === 0 ? undefined : trimmed;
      },
      z
        .string()
        .min(minLen, `${label} minimal ${minLen} karakter.`)
        .max(maxLen, `${label} maksimal ${maxLen} karakter.`)
        .optional()
    );
}

export const participantQuerySchema = z.object({
  companyId: z.string().trim().min(1).max(128).optional(),
  orgId: z.string().trim().min(1).max(128).optional(),
});

export const createEmployeeInvitationSchema = z
  .object({
    companyId: z.string().trim().min(1).max(128).optional(),
    expiryDays: z.preprocess(
      (value) => {
        if (typeof value === 'number') return value;
        if (typeof value === 'string') {
          const trimmed = value.trim();
          if (!trimmed) return undefined;
          const parsed = Number(trimmed);
          return Number.isFinite(parsed) ? parsed : Number.NaN;
        }
        return undefined;
      },
      z
        .number({
          error: (issue) =>
            issue.input === undefined ? C.requiredFieldError : C.invalidExpiryError,
        })
        .int(C.invalidExpiryError)
        .refine((val) => ALLOWED_EXPIRY_DAYS.has(val), {
          message: C.invalidExpiryError,
        })
    ),
    maxUses: z.preprocess(
      (value) => {
        if (typeof value === 'number') return value;
        if (typeof value === 'string') {
          const trimmed = value.trim();
          if (!trimmed) return undefined;
          if (!/^-?\d+$/.test(trimmed)) return Number.NaN;
          return Number(trimmed);
        }
        return undefined;
      },
      z
        .number({
          error: (issue) =>
            issue.input === undefined ? C.requiredFieldError : C.positiveNumberError,
        })
        .int(C.positiveNumberError)
        .min(1, C.positiveNumberError)
        .max(MAX_INVITATION_USES, C.maxUsesExceededError)
    ),
    inviteeEmail: z.preprocess(
      (value) => {
        if (typeof value !== 'string') return undefined;
        const trimmed = value.trim().toLowerCase();
        return trimmed.length === 0 ? undefined : trimmed;
      },
      z
        .string()
        .max(254, C.invalidEmailError)
        .regex(PARTICIPANT_EMAIL_REGEX, C.invalidEmailError)
        .optional()
    ),
    inviteeName: optionalTrimmedString(120, 2, 'Nama karyawan'),
    employeeNumber: z.preprocess(
      (value) => {
        if (typeof value !== 'string') return undefined;
        const trimmed = value.trim();
        return trimmed.length === 0 ? undefined : trimmed;
      },
      z
        .string()
        .min(2, 'NIK / ID karyawan minimal 2 karakter.')
        .max(64, 'NIK / ID karyawan maksimal 64 karakter.')
        .regex(EMPLOYEE_NUMBER_REGEX, C.invalidEmployeeNumberError)
        .optional()
    ),
    department: optionalTrimmedString(100, 2, 'Divisi'),
    jobPosition: optionalTrimmedString(100, 2, 'Jabatan'),
  })
  .superRefine((data, ctx) => {
    if (data.inviteeEmail && !data.inviteeName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['inviteeName'],
        message: C.nameRequiredWithEmailError,
      });
    }
  });

export const resendEmployeeInvitationSchema = z.object({
  companyId: z.string().trim().min(1).max(128).optional(),
  invitationId: z.string().trim().min(1, 'ID undangan wajib diisi.').max(128),
});

export const revokeEmployeeInvitationSchema = z.object({
  companyId: z.string().trim().min(1).max(128).optional(),
  invitationId: z.string().trim().min(1, 'ID undangan wajib diisi.').max(128),
  reason: z.preprocess(
    (value) => {
      if (typeof value !== 'string') return undefined;
      const trimmed = value.trim();
      return trimmed.length === 0 ? undefined : trimmed;
    },
    z.string().max(240, 'Alasan pencabutan maksimal 240 karakter.').optional()
  ),
});

export const deactivateParticipantSchema = z.object({
  companyId: z.string().trim().min(1).max(128).optional(),
  userId: z.string().trim().min(1, 'ID peserta wajib diisi.').max(128),
  reason: z.preprocess(
    (value) => {
      if (typeof value !== 'string') return undefined;
      const trimmed = value.trim();
      return trimmed.length === 0 ? undefined : trimmed;
    },
    z.string().max(240, 'Alasan penonaktifan maksimal 240 karakter.').optional()
  ),
});

export type CreateEmployeeInvitationInput = z.infer<typeof createEmployeeInvitationSchema>;

const CREATE_INVITATION_FIELDS = new Set<CreateEmployeeInvitationFieldName>([
  'expiryDays',
  'maxUses',
  'inviteeEmail',
  'inviteeName',
  'employeeNumber',
  'department',
  'jobPosition',
]);

export function toCreateInvitationFieldErrors(
  error: z.ZodError
): CreateEmployeeInvitationFieldErrors {
  const fieldErrors: CreateEmployeeInvitationFieldErrors = {};

  for (const issue of error.issues) {
    const key = issue.path[0];
    if (
      typeof key === 'string' &&
      CREATE_INVITATION_FIELDS.has(key as CreateEmployeeInvitationFieldName)
    ) {
      const typedKey = key as CreateEmployeeInvitationFieldName;
      if (!fieldErrors[typedKey]) {
        fieldErrors[typedKey] = issue.message;
      }
    }
  }

  return fieldErrors;
}
