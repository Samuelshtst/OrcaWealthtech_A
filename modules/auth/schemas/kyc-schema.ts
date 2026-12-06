import { z } from 'zod';
import {
  KYC_ALLOWED_MIME_TYPES,
  KYC_COPY as M,
  KYC_MAX_FILE_SIZE_BYTES,
} from '../constants/kyc';
import {
  KYC_DOCUMENT_TYPES,
  KYC_PARTNER_CALLBACK_TARGETS,
  type KycFormFieldErrors,
} from '../types/kyc';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function parseValidBirthDate(raw: string): Date | null {
  if (!ISO_DATE_PATTERN.test(raw)) return null;
  const [yearStr, monthStr, dayStr] = raw.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

function isAtLeast17YearsOld(birthDate: Date, referenceDate: Date = new Date()): boolean {
  const refYear = referenceDate.getUTCFullYear();
  const refMonth = referenceDate.getUTCMonth();
  const refDay = referenceDate.getUTCDate();

  let age = refYear - birthDate.getUTCFullYear();
  const monthDiff = refMonth - birthDate.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && refDay < birthDate.getUTCDate())) {
    age -= 1;
  }
  return age >= 17 && age <= 110;
}

export const kycSubmissionSchema = z
  .object({
    consentAccepted: z.boolean().refine((val) => val === true, {
      message: M.consentRequiredError,
    }),
    fullName: z
      .string()
      .trim()
      .min(2, M.fullNameRequired)
      .max(120, 'Nama sesuai identitas maksimal 120 karakter.'),
    nik: z
      .string()
      .trim()
      .regex(/^\d{16}$/, M.nikInvalid),
    dateOfBirth: z
      .string()
      .trim()
      .min(1, M.dobInvalid)
      .superRefine((val, ctx) => {
        const parsedDate = parseValidBirthDate(val);
        if (!parsedDate) {
          ctx.addIssue({
            code: 'custom',
            message: M.dobInvalid,
          });
          return;
        }
        const now = new Date();
        if (parsedDate > now) {
          ctx.addIssue({
            code: 'custom',
            message: M.dobInvalid,
          });
          return;
        }
        if (!isAtLeast17YearsOld(parsedDate, now)) {
          ctx.addIssue({
            code: 'custom',
            message: M.dobUnderage,
          });
        }
      }),
    documentType: z.enum(KYC_DOCUMENT_TYPES).default('KTP'),
    documentFileName: z
      .string()
      .trim()
      .min(1, M.docRequired)
      .max(160, 'Nama file dokumen terlalu panjang.'),
    documentMimeType: z
      .string()
      .trim()
      .min(1, M.docRequired)
      .refine(
        (mime) => (KYC_ALLOWED_MIME_TYPES as readonly string[]).includes(mime.toLowerCase()),
        { message: M.docFormatInvalid }
      ),
    documentFileSizeBytes: z
      .number()
      .int()
      .positive(M.docRequired)
      .max(KYC_MAX_FILE_SIZE_BYTES, M.docSizeExceeded),
    documentChecksumSha256: z
      .string()
      .trim()
      .regex(/^[a-f0-9]{64}$/i, 'Checksum dokumen tidak valid.')
      .optional(),
    idempotencyKey: z
      .string()
      .trim()
      .min(8, 'Kunci idempotensi pengajuan tidak valid.')
      .max(120)
      .optional(),
    /** Khusus mode dev/sandbox untuk menguji skenario timeout/gangguan mitra (UF27 E). */
    simulateTimeout: z.boolean().optional(),
  })
  .strict();

export type KycSubmissionInput = z.infer<typeof kycSubmissionSchema>;

export const kycPartnerCallbackSchema = z
  .object({
    kycVerificationId: z.string().trim().min(1).optional(),
    externalRequestRef: z.string().trim().max(120).optional(),
    externalEventId: z.string().trim().min(4).max(120).optional(),
    targetStatus: z.enum(KYC_PARTNER_CALLBACK_TARGETS),
    reasonSafe: z.string().trim().max(300).optional(),
    correctionFields: z.array(z.string().trim().min(2).max(160)).max(6).optional(),
    allowResubmit: z.boolean().optional(),
    signature: z.string().trim().max(160).optional(),
  })
  .strict();

export type KycPartnerCallbackInput = z.infer<typeof kycPartnerCallbackSchema>;

export function toKycFieldErrors(error: z.ZodError): KycFormFieldErrors {
  const fieldErrors: KycFormFieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? '');
    if (
      key === 'documentFileName' ||
      key === 'documentMimeType' ||
      key === 'documentFileSizeBytes' ||
      key === 'documentChecksumSha256'
    ) {
      if (!fieldErrors.documentFile) {
        fieldErrors.documentFile = issue.message;
      }
      continue;
    }

    if (
      (key === 'consentAccepted' ||
        key === 'fullName' ||
        key === 'nik' ||
        key === 'dateOfBirth') &&
      !fieldErrors[key]
    ) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}
