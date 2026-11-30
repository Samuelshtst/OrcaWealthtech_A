import 'server-only';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/shared/lib/prisma';
import { inferAuditOutcome, recordAuditEvent } from '@/shared/lib/audit-log';
import { ACCOUNT_TYPE_DISPLAY_LABELS } from '../constants/profile';
import {
  ACTIVITY_PAGE_SIZE,
  AUDIT_ACTION_LABELS,
  AUDIT_CATEGORY_LABELS,
  AUDIT_ENTITY_LABELS,
  PRIVACY_SETTING_FIELDS,
  SECURITY_AUDIT_ACTIONS,
  SECURITY_COPY as M,
} from '../constants/security';
import type { ActivityLogQueryInput } from '../schemas/security-schema';
import type { AuthenticatedSession } from '../types/login';
import type { AccountType } from '../types/register';
import type {
  ActivityLogItem,
  ActivityOutcome,
  ActivityTypeFilter,
  LoadActivityLogResult,
} from '../types/security';
import { resolveAuditRequestMeta, type SecurityRequestMeta } from './security-service';

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

function periodStart(period: ActivityLogQueryInput['period'], now = new Date()): Date {
  if (period === '1') {
    // Awal hari ini dalam zona WIB.
    const wib = new Date(now.getTime() + WIB_OFFSET_MS);
    wib.setUTCHours(0, 0, 0, 0);
    return new Date(wib.getTime() - WIB_OFFSET_MS);
  }
  return new Date(now.getTime() - Number(period) * 24 * 60 * 60 * 1000);
}

function typeFilter(type: ActivityTypeFilter): Prisma.AuditLogWhereInput | null {
  switch (type) {
    case 'security':
      return {
        OR: [
          { eventCategory: { in: ['SECURITY', 'PRIVACY'] } },
          { action: { startsWith: 'auth.' } },
          { action: { startsWith: 'privacy.' } },
        ],
      };
    case 'consent':
      return { OR: [{ eventCategory: 'CONSENT' }, { action: { startsWith: 'investment.consent.' } }] };
    case 'instruction':
      return {
        OR: [{ eventCategory: 'INSTRUCTION' }, { action: { startsWith: 'investment.instruction.' } }],
      };
    case 'configuration':
      return {
        OR: [
          { eventCategory: { in: ['ORGANIZATION', 'INTEGRATION'] } },
          { action: { startsWith: 'company.' } },
          { action: { startsWith: 'hris.' } },
        ],
      };
    case 'denied':
      return {
        OR: [
          { outcome: 'DENIED' },
          { action: { contains: 'denied' } },
          { action: { contains: 'rejected' } },
        ],
      };
    default:
      return null;
  }
}

function parseMetadata(json: string | null): Record<string, unknown> {
  if (!json) return {};
  try {
    const parsed = JSON.parse(json) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function resolveOutcome(stored: string, action: string): ActivityOutcome {
  if (stored === 'DENIED' || stored === 'FAILED') return stored;
  return inferAuditOutcome(action);
}

const PRIVACY_FIELD_TITLES = Object.fromEntries(
  PRIVACY_SETTING_FIELDS.map((f) => [f.key, f.title])
) as Record<string, string>;

/**
 * Ringkasan perubahan yang aman (whitelist): tidak pernah meneruskan metadata mentah.
 * Nilai finansial disamarkan (AF-06).
 */
function buildSafeSummary(
  action: string,
  outcome: ActivityOutcome,
  meta: Record<string, unknown>
): { summary: string | null; isMasked: boolean } {
  if (outcome === 'DENIED') return { summary: 'Permintaan ditolak oleh sistem', isMasked: false };

  switch (action) {
    case SECURITY_AUDIT_ACTIONS.loginSucceeded:
      return { summary: 'Sesi masuk baru dibuat', isMasked: false };
    case SECURITY_AUDIT_ACTIONS.loginFailed:
      return { summary: 'Kredensial tidak sesuai', isMasked: false };
    case SECURITY_AUDIT_ACTIONS.passwordChanged: {
      const count = typeof meta.otherSessionsRevoked === 'number' ? meta.otherSessionsRevoked : 0;
      return {
        summary: count > 0 ? `Kata sandi diperbarui, ${count} sesi lain diakhiri` : 'Kata sandi diperbarui',
        isMasked: false,
      };
    }
    case SECURITY_AUDIT_ACTIONS.passwordChangeFailed:
      return { summary: 'Kata sandi saat ini tidak sesuai', isMasked: false };
    case SECURITY_AUDIT_ACTIONS.privacyUpdated: {
      const changes = Array.isArray(meta.changes) ? meta.changes : [];
      const parts = changes
        .map((c) => {
          if (!c || typeof c !== 'object') return null;
          const { field, after } = c as { field?: unknown; after?: unknown };
          const title = typeof field === 'string' ? PRIVACY_FIELD_TITLES[field] : undefined;
          if (!title) return null;
          return `${title}: ${after ? 'Aktif' : 'Nonaktif'}`;
        })
        .filter(Boolean);
      return { summary: parts.length ? parts.join('; ') : 'Preferensi diperbarui', isMasked: false };
    }
    case 'investment.consent.recorded':
      return { summary: 'Status: Belum → Disetujui', isMasked: false };
    case 'investment.consent.updated':
      return { summary: 'Rincian kontribusi diperbarui', isMasked: true };
    case 'investment.consent.revoked':
      return { summary: 'Status: Disetujui → Dicabut', isMasked: false };
    case 'investment.instruction.created':
      return { summary: 'Instruksi berkala baru dibuat', isMasked: true };
    case 'investment.instruction.updated':
      return { summary: 'Nilai kontribusi diperbarui', isMasked: true };
    case 'investment.instruction.paused':
      return { summary: 'Status: Aktif → Dijeda', isMasked: false };
    case 'investment.instruction.resumed':
      return { summary: 'Status: Dijeda → Aktif', isMasked: false };
    case 'investment.instruction.canceled':
      return { summary: 'Status: Aktif → Dibatalkan', isMasked: false };
    case 'company.profile.updated':
      return { summary: 'Profil organisasi diperbarui', isMasked: false };
    default:
      return { summary: null, isMasked: false };
  }
}

function labelForAction(action: string, category: string): string {
  return AUDIT_ACTION_LABELS[action] ?? AUDIT_CATEGORY_LABELS[category] ?? 'Aktivitas akun';
}

function actorLabelFor(actor: { accountType: string } | null, actorRole: string | null): string {
  const role = (actorRole ?? actor?.accountType ?? '') as AccountType;
  return ACCOUNT_TYPE_DISPLAY_LABELS[role] ?? (actor ? 'Pengguna' : 'Sistem');
}

async function recordAuditViewDenied(
  session: AuthenticatedSession,
  meta: SecurityRequestMeta,
  reason: string
) {
  const safeMeta = await resolveAuditRequestMeta(session.user.id, meta);
  await recordAuditEvent({
    actorUserId: session.user.id,
    subjectUserId: session.user.id,
    actorRole: session.user.accountType,
    action: SECURITY_AUDIT_ACTIONS.auditAccessDenied,
    entityType: 'audit_log',
    entityId: 'system_audit',
    eventCategory: 'DATA_ACCESS',
    outcome: 'DENIED',
    severity: 'WARNING',
    denialReason: reason,
    ipAddress: safeMeta.ipAddress,
    userAgent: safeMeta.userAgent,
  }).catch(() => {
    console.error('[auth/audit] gagal mencatat penolakan akses audit');
  });
}

/** Mengambil ID perusahaan tempat pengguna menjadi admin aktif (cakupan organisasi). */
async function getAdminCompanyIds(session: AuthenticatedSession): Promise<string[]> {
  if (session.user.accountType !== 'company_admin') return [];
  const rows = await prisma.companyAdmin.findMany({
    where: { userId: session.user.id, status: 'active' },
    select: { companyId: true },
  });
  return rows.map((r) => r.companyId);
}

/**
 * Daftar catatan aktivitas sesuai hak akses (uf25 §3.3):
 * - Tab "Aktivitas Saya": catatan di mana pengguna adalah aktor/subjek, tanpa log SYSTEM_ADMIN_ONLY.
 * - Tab "Audit Sistem": khusus admin perusahaan aktif, terbatas pada perusahaan yang dikelolanya.
 *   Peran lain ditolak & penolakan dicatat (AF-02).
 */
export async function listActivityLogsBySession(
  session: AuthenticatedSession,
  query: ActivityLogQueryInput,
  meta: SecurityRequestMeta
): Promise<LoadActivityLogResult> {
  try {
    const companyIds = await getAdminCompanyIds(session);
    const canViewSystemAudit = companyIds.length > 0;

    if (query.tab === 'audit' && !canViewSystemAudit) {
      await recordAuditViewDenied(
        session,
        meta,
        session.user.accountType === 'company_admin' ? 'NO_ACTIVE_COMPANY_SCOPE' : 'ROLE_FORBIDDEN'
      );
      return { ok: false, code: 'FORBIDDEN', message: M.forbiddenMessage };
    }

    const scope: Prisma.AuditLogWhereInput =
      query.tab === 'audit'
        ? { companyId: { in: companyIds } }
        : { OR: [{ actorUserId: session.user.id }, { subjectUserId: session.user.id }] };

    const visibleScopes =
      query.tab === 'audit' ? ['USER_AND_ADMIN', 'COMPANY_ADMIN'] : ['USER_AND_ADMIN'];

    const filters: Prisma.AuditLogWhereInput[] = [
      scope,
      { createdAt: { gte: periodStart(query.period) } },
    ];
    const tf = typeFilter(query.type);
    if (tf) filters.push(tf);

    const where: Prisma.AuditLogWhereInput = {
      AND: [...filters, { visibilityScope: { in: visibleScopes } }],
    };
    const hiddenWhere: Prisma.AuditLogWhereInput = {
      AND: [...filters, { visibilityScope: { notIn: visibleScopes } }],
    };

    const pageSize = ACTIVITY_PAGE_SIZE;
    const [total, hiddenCount, rows] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.count({ where: hiddenWhere }),
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          action: true,
          eventCategory: true,
          entityType: true,
          outcome: true,
          actorRole: true,
          metadataJson: true,
          createdAt: true,
          actor: { select: { accountType: true } },
        },
      }),
    ]);

    const items: ActivityLogItem[] = rows.map((row) => {
      const outcome = resolveOutcome(row.outcome, row.action);
      const { summary, isMasked } = buildSafeSummary(
        row.action,
        outcome,
        parseMetadata(row.metadataJson)
      );
      return {
        id: row.id,
        occurredAt: row.createdAt.toISOString(),
        action: row.action,
        label: outcome === 'DENIED' && !AUDIT_ACTION_LABELS[row.action]
          ? 'Akses ditolak'
          : labelForAction(row.action, row.eventCategory),
        category: row.eventCategory,
        objectLabel:
          outcome === 'DENIED'
            ? 'Data di luar kewenangan'
            : AUDIT_ENTITY_LABELS[row.entityType] ?? 'Objek terkait',
        outcome,
        summary,
        isMasked,
        actorLabel: query.tab === 'audit' ? actorLabelFor(row.actor, row.actorRole) : null,
      };
    });

    return {
      ok: true,
      data: {
        query,
        items,
        total,
        pageSize,
        hasMasked: items.some((i) => i.isMasked),
        partiallyFiltered: hiddenCount > 0,
        canViewSystemAudit,
      },
    };
  } catch (error) {
    console.error(
      `[auth/audit] gagal memuat catatan (${error instanceof Error ? error.name : 'unknown'})`
    );
    return { ok: false, code: 'SERVICE_UNAVAILABLE', message: M.loadFailed };
  }
}
