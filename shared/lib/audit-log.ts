import 'server-only';
import type { Prisma } from '@prisma/client';
import { prisma } from './prisma';

export type AuditDbClient = Prisma.TransactionClient | typeof prisma;

export interface RecordAuditEventInput {
  actorUserId?: string | null;
  companyId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

const SENSITIVE_METADATA_KEY_PATTERN = /(password|token|secret|hash|authorization|cookie)/i;

function sanitizeAuditMetadata(
  metadata: Record<string, unknown> | null | undefined
): string | null {
  if (!metadata) return null;

  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (SENSITIVE_METADATA_KEY_PATTERN.test(key)) {
      continue;
    }
    if (value !== undefined) {
      cleaned[key] = value;
    }
  }

  if (Object.keys(cleaned).length === 0) {
    return null;
  }

  try {
    return JSON.stringify(cleaned);
  } catch {
    return null;
  }
}

/**
 * Mencatat aktivitas perubahan penting ke tabel audit bersama (`audit_logs`, fondasi PB-25).
 * Mendukung eksekusi atomik di dalam Prisma transaction client (`tx`) agar tidak ada
 * perubahan data bisnis yang tersimpan tanpa jejak audit.
 */
export async function recordAuditEvent(
  input: RecordAuditEventInput,
  client: AuditDbClient = prisma
): Promise<{ id: string; createdAt: Date }> {
  return client.auditLog.create({
    data: {
      actorUserId: input.actorUserId ?? null,
      companyId: input.companyId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      metadataJson: sanitizeAuditMetadata(input.metadata),
      ipAddress: input.ipAddress?.slice(0, 128) ?? null,
      userAgent: input.userAgent?.slice(0, 512) ?? null,
    },
    select: {
      id: true,
      createdAt: true,
    },
  });
}
