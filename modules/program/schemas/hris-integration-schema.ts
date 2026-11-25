import { z } from 'zod';
import {
  HRIS_COPY as C,
  HRIS_SANDBOX_ENVIRONMENT,
} from '../constants/hris-integration';
import type {
  HrisIntegrationFieldErrors,
  HrisIntegrationFormFieldName,
} from '../types/hris-integration';

const ALLOWED_AUTH_METHODS = [
  'api_key',
  'bearer_token',
  'oauth2_client_credentials',
  'basic_auth',
] as const;

const ALLOWED_PAYROLL_SCHEDULES = [
  'monthly_25',
  'monthly_end',
  'biweekly',
  'manual_sandbox',
] as const;

/**
 * Pola host/path yang mengindikasikan lingkungan produksi atau berbahaya (SSRF / non-sandbox).
 */
const PRODUCTION_ENDPOINT_PATTERN =
  /(^|[./_-])(prod|production|live|realtime|payroll-live|api-prod)([./_-]|$)/i;

const SANDBOX_INDICATOR_PATTERN =
  /(sandbox|sbx|staging|stage|dev|test|mock|sim|uat)/i;

const PRIVATE_OR_LOCAL_HOST_PATTERN =
  /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|169\.254\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+|\[?::1\]?|0\.0\.0\.0)$/i;

const PRODUCTION_CREDENTIAL_PATTERN =
  /^(prod_|production_|live_|pk_live_|sk_live_|rk_live_)/i;

export type EndpointValidationResult =
  | { ok: true; normalizedUrl: string }
  | { ok: false; reason: 'invalid_format' | 'non_sandbox'; message: string };

/**
 * Memvalidasi format HTTPS URL serta guardrail ketat khusus lingkungan sandbox (AF-04 & AF-05).
 */
export function validateSandboxEndpointUrl(rawUrl: string): EndpointValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, reason: 'invalid_format', message: C.requiredField };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: 'invalid_format', message: C.invalidHttpsUrl };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, reason: 'invalid_format', message: C.invalidHttpsUrl };
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || !host.includes('.') || host.endsWith('.')) {
    return { ok: false, reason: 'invalid_format', message: C.invalidHttpsUrl };
  }

  if (PRIVATE_OR_LOCAL_HOST_PATTERN.test(host)) {
    return { ok: false, reason: 'non_sandbox', message: C.af05EndpointNotSandbox };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'invalid_format', message: C.invalidHttpsUrl };
  }

  const combinedTarget = `${host}${parsed.pathname}`;
  if (PRODUCTION_ENDPOINT_PATTERN.test(combinedTarget)) {
    return { ok: false, reason: 'non_sandbox', message: C.af05EndpointNotSandbox };
  }

  if (!SANDBOX_INDICATOR_PATTERN.test(combinedTarget)) {
    return { ok: false, reason: 'non_sandbox', message: C.af05EndpointNotSandbox };
  }

  return {
    ok: true,
    normalizedUrl: parsed.toString().replace(/\/$/, ''),
  };
}

/**
 * Memeriksa apakah nilai kredensial mengindikasikan rahasia/token produksi (AF-05).
 */
export function isProductionCredentialPattern(rawCredential: string): boolean {
  const trimmed = rawCredential.trim();
  if (!trimmed) return false;
  return PRODUCTION_CREDENTIAL_PATTERN.test(trimmed);
}

export const hrisIntegrationQuerySchema = z.object({
  companyId: z.string().trim().min(1).max(128).optional(),
  orgId: z.string().trim().min(1).max(128).optional(),
});

/**
 * Skema Zod utama untuk menyimpan / memperbarui konfigurasi konektor HRIS/Payroll Mode Sandbox (PB-14).
 */
export const saveHrisIntegrationSchema = z
  .object({
    companyId: z.string().trim().min(1, 'ID perusahaan wajib disertakan.').max(128),
    integrationId: z.string().trim().min(1).max(128).optional(),
    name: z
      .string()
      .trim()
      .min(1, C.requiredField)
      .min(3, 'Nama integrasi minimal 3 karakter.')
      .max(100, 'Nama integrasi maksimal 100 karakter.'),
    providerName: z
      .string()
      .trim()
      .min(1, C.requiredField)
      .max(80, 'Nama penyedia maksimal 80 karakter.'),
    endpointUrl: z
      .string()
      .trim()
      .min(1, C.requiredField)
      .max(512, 'Alamat endpoint terlalu panjang.'),
    authMethod: z.enum(ALLOWED_AUTH_METHODS, {
      message: C.requiredField,
    }),
    payrollCycleSchedule: z.enum(ALLOWED_PAYROLL_SCHEDULES, {
      message: C.requiredField,
    }),
    /**
     * Kredensial wajib saat membuat integrasi baru; saat memperbarui konfigurasi eksisting,
     * boleh dikosongkan untuk mempertahankan kredensial aman yang sudah tersimpan di vault.
     */
    credential: z.string().trim().max(512, 'Kredensial terlalu panjang.').optional().default(''),
    /** Environment dikunci ketat hanya menerima 'sandbox' (AF-05). */
    environment: z
      .literal(HRIS_SANDBOX_ENVIRONMENT, {
        message: C.af05ProductionRejected,
      })
      .default(HRIS_SANDBOX_ENVIRONMENT),
  })
  .superRefine((data, ctx) => {
    const endpointCheck = validateSandboxEndpointUrl(data.endpointUrl);
    if (!endpointCheck.ok) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endpointUrl'],
        message: endpointCheck.message,
      });
    }

    const isCreate = !data.integrationId;
    if (isCreate && data.credential.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['credential'],
        message: C.requiredField,
      });
    } else if (data.credential.length > 0 && data.credential.length < 4) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['credential'],
        message: 'Kredensial sandbox minimal 4 karakter.',
      });
    } else if (isProductionCredentialPattern(data.credential)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['credential'],
        message: C.af05CredentialProduction,
      });
    }
  });

export type SaveHrisIntegrationInput = z.infer<typeof saveHrisIntegrationSchema>;

export const retestHrisConnectionSchema = z.object({
  companyId: z.string().trim().min(1, 'ID perusahaan wajib disertakan.').max(128),
  integrationId: z.string().trim().min(1, 'ID integrasi wajib disertakan.').max(128),
});

export const runHrisSandboxSyncSchema = z.object({
  companyId: z.string().trim().min(1, 'ID perusahaan wajib disertakan.').max(128),
  integrationId: z.string().trim().min(1, 'ID integrasi wajib disertakan.').max(128),
  /** Opsional: simulasi skenario tertentu pada pengujian lokal/sandbox terkontrol. */
  simulationMode: z
    .enum(['normal', 'timeout', 'non_sandbox_data', 'disconnected'])
    .optional(),
});

export const disconnectHrisIntegrationSchema = z.object({
  companyId: z.string().trim().min(1, 'ID perusahaan wajib disertakan.').max(128),
  integrationId: z.string().trim().min(1, 'ID integrasi wajib disertakan.').max(128),
  reason: z.string().trim().max(240, 'Alasan maksimal 240 karakter.').optional(),
});

const FORM_FIELD_SET = new Set<string>([
  'name',
  'providerName',
  'endpointUrl',
  'authMethod',
  'payrollCycleSchedule',
  'credential',
]);

export function toHrisIntegrationFieldErrors(
  issues: ReadonlyArray<z.ZodIssue>
): HrisIntegrationFieldErrors {
  const fieldErrors: HrisIntegrationFieldErrors = {};
  for (const issue of issues) {
    const firstKey = issue.path[0];
    if (typeof firstKey === 'string' && FORM_FIELD_SET.has(firstKey)) {
      const typedKey = firstKey as HrisIntegrationFormFieldName;
      if (!fieldErrors[typedKey]) {
        fieldErrors[typedKey] = issue.message;
      }
    }
  }
  return fieldErrors;
}

/**
 * Memeriksa apakah kegagalan validasi disebabkan oleh upaya koneksi produksi (AF-05).
 */
export function hasNonSandboxViolation(
  rawPayload: unknown,
  fieldErrors: HrisIntegrationFieldErrors
): boolean {
  if (rawPayload && typeof rawPayload === 'object') {
    const envValue = (rawPayload as Record<string, unknown>).environment;
    if (envValue !== undefined && envValue !== HRIS_SANDBOX_ENVIRONMENT) {
      return true;
    }
  }
  return (
    fieldErrors.endpointUrl === C.af05EndpointNotSandbox ||
    fieldErrors.credential === C.af05CredentialProduction
  );
}
