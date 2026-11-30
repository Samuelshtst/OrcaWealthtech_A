import 'server-only';
import type { Prisma } from '@prisma/client';
import { prisma } from './prisma';

export type AuditDbClient = Prisma.TransactionClient | typeof prisma;

export type AuditEventCategory =
  | 'SECURITY'
  | 'PRIVACY'
  | 'CONSENT'
  | 'INSTRUCTION'
  | 'ORGANIZATION'
  | 'INTEGRATION'
  | 'DATA_ACCESS'
  | 'GENERAL';

export type AuditOutcome = 'SUCCESS' | 'DENIED' | 'FAILED';
export type AuditSeverity = 'INFO' | 'WARNING' | 'CRITICAL';
export type AuditVisibilityScope = 'USER_AND_ADMIN' | 'COMPANY_ADMIN' | 'SYSTEM_ADMIN_ONLY';

export interface RecordAuditEventInput {
  actorUserId?: string | null;
  /** Pemilik akun/objek yang terdampak (PB-25). Default: actorUserId. */
  subjectUserId?: string | null;
  companyId?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  /** Bila tidak diisi, kategori diturunkan dari prefiks `action`. */
  eventCategory?: AuditEventCategory;
  /** Bila tidak diisi, outcome diturunkan dari `action` (denied/rejected → DENIED). */
  outcome?: AuditOutcome;
  severity?: AuditSeverity;
  denialReason?: string | null;
  visibilityScope?: AuditVisibilityScope;
  metadata?: Record<string, unknown> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

const SENSITIVE_METADATA_KEY_PATTERN =
  /(password|passwd|token|secret|hash|authorization|cookie|credential|apikey|api_key)/i;

const MAX_METADATA_DEPTH = 4;

function sanitizeValue(value: unknown, depth: number): { value: unknown; stripped: boolean } {
  if (value === null || typeof value !== 'object') {
    return { value, stripped: false };
  }
  if (depth >= MAX_METADATA_DEPTH) {
    return { value: '[ringkas]', stripped: true };
  }
  if (value instanceof Date) {
    return { value: value.toISOString(), stripped: false };
  }
  if (Array.isArray(value)) {
    let stripped = false;
    const items = value.slice(0, 50).map((item) => {
      const res = sanitizeValue(item, depth + 1);
      stripped = stripped || res.stripped;
      return res.value;
    });
    return { value: items, stripped };
  }
  return sanitizeRecord(value as Record<string, unknown>, depth + 1);
}

function sanitizeRecord(
  record: Record<string, unknown>,
  depth: number
): { value: Record<string, unknown>; stripped: boolean } {
  const cleaned: Record<string, unknown> = {};
  let stripped = false;
  for (const [key, raw] of Object.entries(record)) {
    if (SENSITIVE_METADATA_KEY_PATTERN.test(key)) {
      stripped = true;
      continue;
    }
    if (raw === undefined) continue;
    const res = sanitizeValue(raw, depth);
    stripped = stripped || res.stripped;
    cleaned[key] = res.value;
  }
  return { value: cleaned, stripped };
}

/**
 * Sanitasi metadata audit (AF-06): menghapus kunci sensitif (password, token, secret, hash, dsb.)
 * secara rekursif sebelum disimpan.
 */
export function sanitizeAuditMetadata(
  metadata: Record<string, unknown> | null | undefined
): { json: string | null; stripped: boolean } {
  if (!metadata) return { json: null, stripped: false };

  const { value, stripped } = sanitizeRecord(metadata, 0);
  if (Object.keys(value).length === 0) {
    return { json: null, stripped };
  }

  try {
    return { json: JSON.stringify(value), stripped };
  } catch {
    return { json: null, stripped: true };
  }
}

/** Menurunkan kategori event dari prefiks nama aksi agar fitur lama tetap terklasifikasi. */
export function inferAuditCategory(action: string): AuditEventCategory {
  const a = action.toLowerCase();
  if (a.includes('access_denied') || a.includes('.denied') || a.includes('drilldown_denied')) {
    return 'DATA_ACCESS';
  }
  if (a.startsWith('auth.')) return 'SECURITY';
  if (a.startsWith('privacy.')) return 'PRIVACY';
  if (a.startsWith('investment.consent.')) return 'CONSENT';
  if (a.startsWith('investment.instruction.')) return 'INSTRUCTION';
  if (a.startsWith('company.')) return 'ORGANIZATION';
  if (a.startsWith('hris.')) return 'INTEGRATION';
  return 'GENERAL';
}

/** Menurunkan hasil event dari nama aksi bila pemanggil tidak menentukan secara eksplisit. */
export function inferAuditOutcome(action: string): AuditOutcome {
  const a = action.toLowerCase();
  if (a.includes('denied') || a.includes('rejected') || a.includes('forbidden')) return 'DENIED';
  if (a.endsWith('.failed') || a.includes('_failed')) return 'FAILED';
  return 'SUCCESS';
}

/**
 * Mencatat aktivitas perubahan penting ke tabel audit bersama (`audit_logs`, PB-25).
 * Bersifat append-only. Mendukung eksekusi atomik di dalam Prisma transaction client (`tx`)
 * agar tidak ada perubahan data bisnis yang tersimpan tanpa jejak audit.
 */
export async function recordAuditEvent(
  input: RecordAuditEventInput,
  client: AuditDbClient = prisma
): Promise<{ id: string; createdAt: Date }> {
  const { json, stripped } = sanitizeAuditMetadata(input.metadata);
  const outcome = input.outcome ?? inferAuditOutcome(input.action);

  return client.auditLog.create({
    data: {
      actorUserId: input.actorUserId ?? null,
      subjectUserId:
        input.subjectUserId !== undefined ? input.subjectUserId : input.actorUserId ?? null,
      companyId: input.companyId ?? null,
      actorRole: input.actorRole ?? null,
      eventCategory: input.eventCategory ?? inferAuditCategory(input.action),
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      outcome,
      severity: input.severity ?? (outcome === 'SUCCESS' ? 'INFO' : 'WARNING'),
      denialReason: input.denialReason?.slice(0, 120) ?? null,
      visibilityScope: input.visibilityScope ?? 'USER_AND_ADMIN',
      isSanitized: true,
      metadataJson: json,
      ipAddress: input.ipAddress?.slice(0, 128) ?? null,
      userAgent: input.userAgent?.slice(0, 512) ?? null,
    },
    select: {
      id: true,
      createdAt: true,
    },
  }).then((row) => {
    if (stripped) {
      // AF-06: catat bahwa field terlarang telah dihapus, tanpa menulis nilainya.
      console.warn(`[audit] metadata sensitif disaring untuk aksi ${input.action}`);
    }
    return row;
  });
}
