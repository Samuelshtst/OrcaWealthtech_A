import 'server-only';
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { notifyKycEvent } from '@/modules/notifications/server';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  isPrototypeModeEnabled,
  PROTOTYPE_AUTO_VERIFIED_NOTE,
} from '@/shared/lib/prototype-mode';
import {
  formatKycWibDateTime,
  KYC_AUDIT_ACTIONS,
  KYC_CONSENT_VERSION,
  KYC_COPY as M,
  KYC_DEFAULT_PARTNER,
  KYC_VERIFY_PATH,
  maskNik,
} from '../constants/kyc';
import type { KycPartnerCallbackInput, KycSubmissionInput } from '../schemas/kyc-schema';
import type {
  KycDocumentSummary,
  KycDocumentType,
  KycDocumentVerificationStatus,
  KycEligibilityResult,
  KycEventSource,
  KycHistoryEventItem,
  KycIngestionStatus,
  KycStatus,
  KycSubmissionSummary,
  KycWorkspaceData,
  KycWorkspaceInitialState,
  ReloadKycStatusActionResult,
  SimulateKycCallbackActionResult,
  SubmitKycActionResult,
} from '../types/kyc';
import type { AuthenticatedSession } from '../types/login';

export interface KycRequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

const RETENTION_DAYS = 90;

/**
 * Simulator callback mitra KYC aktif pada mode development/sandbox.
 * Dapat dimatikan eksplisit melalui ORCA_KYC_SIMULATOR_MODE=false.
 */
export function isKycSandboxSimulatorEnabled(): boolean {
  if (process.env.ORCA_KYC_SIMULATOR_MODE === 'false') return false;
  if (process.env.ORCA_KYC_SIMULATOR_MODE === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

function isKycEligibleRole(role: string): role is 'employee' | 'individual' {
  return role === 'employee' || role === 'individual';
}

function getKycHashPepper(): string {
  return process.env.KYC_HASH_PEPPER?.trim() || process.env.JWT_SECRET?.trim() || 'orca-kyc-dev-pepper';
}

/** Hash satu arah NIK (HMAC-SHA256) agar NIK mentah tidak pernah disimpan di database maupun audit log. */
export function hashIdentityNumber(nik: string): string {
  const digits = nik.replace(/\D/g, '');
  return createHmac('sha256', getKycHashPepper())
    .update(`orca:kyc:nik:v1:${digits}`)
    .digest('hex');
}

function generateKycReferenceCode(): string {
  const year = new Date().getUTCFullYear();
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  return `KYC-${year}-${suffix}`;
}

function generateExternalRequestRef(): string {
  return `SIM-KYC-${randomBytes(4).toString('hex').toUpperCase()}`;
}

function sanitizeFileNameForVault(fileName: string): string {
  const base = fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  return base || 'dokumen-ktp.jpg';
}

function extractFileNameHint(storageRef: string): string {
  const parts = storageRef.split('/').filter(Boolean);
  return parts[parts.length - 1] || 'dokumen-identitas.jpg';
}

function normalizeKycStatus(value: string | null | undefined): KycStatus {
  switch (value) {
    case 'NOT_STARTED':
    case 'PENDING':
    case 'APPROVED':
    case 'NEEDS_CORRECTION':
    case 'REJECTED':
    case 'ERROR':
      return value;
    default:
      return 'PENDING';
  }
}

function normalizeDocumentType(value: string): KycDocumentType {
  switch (value) {
    case 'KTP':
    case 'SELFIE_LIVENESS':
    case 'NPWP':
    case 'PASSPORT':
    case 'OTHER':
      return value;
    default:
      return 'KTP';
  }
}

function normalizeDocumentStatus(value: string): KycDocumentVerificationStatus {
  switch (value) {
    case 'UPLOADED':
    case 'SUBMITTED':
    case 'VERIFIED':
    case 'NEEDS_CORRECTION':
    case 'REJECTED':
    case 'EXPIRED':
    case 'PURGED':
      return value;
    default:
      return 'SUBMITTED';
  }
}

function normalizeEventSource(value: string): KycEventSource {
  switch (value) {
    case 'INTERNAL_ORCA':
    case 'PARTNER_API':
    case 'PARTNER_WEBHOOK':
    case 'SIMULATOR':
      return value;
    default:
      return 'INTERNAL_ORCA';
  }
}

function normalizeIngestionStatus(value: string): KycIngestionStatus {
  switch (value) {
    case 'APPLIED':
    case 'IGNORED_DUPLICATE':
    case 'QUARANTINED_INVALID':
      return value;
    default:
      return 'APPLIED';
  }
}

interface ParsedCorrectionPayload {
  items: string[];
  allowResubmit: boolean;
}

function parseCorrectionFieldsJson(raw: string | null | undefined): ParsedCorrectionPayload {
  if (!raw) return { items: [], allowResubmit: true };
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return {
        items: parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0),
        allowResubmit: true,
      };
    }
    if (parsed && typeof parsed === 'object') {
      const obj = parsed as { items?: unknown; allowResubmit?: unknown };
      const items = Array.isArray(obj.items)
        ? obj.items.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        : [];
      const allowResubmit =
        typeof obj.allowResubmit === 'boolean' ? obj.allowResubmit : true;
      return { items, allowResubmit };
    }
  } catch {
    // Abaikan JSON tidak valid
  }
  return { items: [], allowResubmit: true };
}

function serializeCorrectionFieldsJson(items: string[], allowResubmit: boolean): string | null {
  if (items.length === 0 && allowResubmit) return null;
  return JSON.stringify({ items, allowResubmit });
}

/**
 * Helper lintas modul (AC-4 / PB-28 / transaksi investasi):
 * memeriksa apakah pengguna telah memiliki status KYC APPROVED dari mitra yang valid.
 */
export async function checkUserKycEligibility(userId: string): Promise<KycEligibilityResult> {
  const latest = await prisma.kycVerification.findFirst({
    where: { userId, isLatest: true },
    orderBy: { createdAt: 'desc' },
    select: {
      status: true,
      referenceCode: true,
    },
  });

  if (!latest) {
    return {
      isEligible: false,
      status: 'NOT_STARTED',
      referenceCode: null,
      message: M.txBlockedMessage,
      actionPath: KYC_VERIFY_PATH,
    };
  }

  const status = normalizeKycStatus(latest.status);
  const isEligible = status === 'APPROVED';

  return {
    isEligible,
    status,
    referenceCode: latest.referenceCode,
    message: isEligible
      ? 'Verifikasi KYC Anda telah berhasil.'
      : M.txBlockedMessage,
    actionPath: KYC_VERIFY_PATH,
  };
}

async function buildKycWorkspaceData(
  session: AuthenticatedSession
): Promise<KycWorkspaceData> {
  const submissions = await prisma.kycVerification.findMany({
    where: { userId: session.user.id },
    orderBy: [{ submissionNumber: 'desc' }, { createdAt: 'desc' }],
    take: 10,
    include: {
      documents: {
        orderBy: { createdAt: 'desc' },
      },
      events: {
        orderBy: { receivedAt: 'desc' },
        take: 20,
      },
    },
  });

  const latestRow = submissions.find((row) => row.isLatest) ?? submissions[0] ?? null;

  // Periksa apakah terdapat callback terkarantina terkait referensi pengajuan terakhir (UF27 F).
  let hasQuarantinedCallbackWarning = false;
  if (latestRow?.externalRequestRef) {
    const quarantined = await prisma.kycVerificationEvent.findFirst({
      where: {
        externalRequestRef: latestRow.externalRequestRef,
        ingestionStatus: 'QUARANTINED_INVALID',
      },
      orderBy: { receivedAt: 'desc' },
      select: { id: true, receivedAt: true },
    });
    if (quarantined) {
      hasQuarantinedCallbackWarning =
        !latestRow.lastReceivedAt || quarantined.receivedAt >= latestRow.lastReceivedAt;
    }
  }

  let latestSubmission: KycSubmissionSummary | null = null;
  if (latestRow) {
    const parsedMeta = parseCorrectionFieldsJson(latestRow.correctionFieldsJson);
    const documents: KycDocumentSummary[] = latestRow.documents.map((doc) => ({
      id: doc.id,
      documentType: normalizeDocumentType(doc.documentType),
      fileNameHint: extractFileNameHint(doc.storageRef),
      fileMimeType: doc.fileMimeType,
      fileSizeBytes: doc.fileSizeBytes,
      verificationStatus: normalizeDocumentStatus(doc.verificationStatus),
      rejectionReasonSafe: doc.rejectionReasonSafe,
      createdAtIso: doc.createdAt.toISOString(),
    }));

    const events: KycHistoryEventItem[] = latestRow.events.map((evt) => ({
      id: evt.id,
      eventSource: normalizeEventSource(evt.eventSource),
      previousStatus: evt.previousStatus ? normalizeKycStatus(evt.previousStatus) : null,
      newStatus: normalizeKycStatus(evt.newStatus),
      rawPartnerStatus: evt.rawPartnerStatus,
      ingestionStatus: normalizeIngestionStatus(evt.ingestionStatus),
      safeMessage: evt.safeMessage,
      receivedAtIso: evt.receivedAt.toISOString(),
      receivedAtLabel: formatKycWibDateTime(evt.receivedAt),
    }));

    latestSubmission = {
      id: latestRow.id,
      referenceCode: latestRow.referenceCode,
      submissionNumber: latestRow.submissionNumber,
      isLatest: latestRow.isLatest,
      kycProviderCode: latestRow.kycProviderCode,
      kycProviderName: latestRow.kycProviderName,
      externalRequestRef: latestRow.externalRequestRef,
      status: normalizeKycStatus(latestRow.status),
      rawPartnerStatus: latestRow.rawPartnerStatus,
      technicalErrorCode: latestRow.technicalErrorCode,
      technicalErrorSummary: latestRow.technicalErrorSummary,
      correctionItems: parsedMeta.items,
      reasonSafe: latestRow.reasonSafe,
      verifiedLegalName: latestRow.verifiedLegalName,
      maskedIdentityNumber: latestRow.maskedIdentityNumber,
      isSimulated: latestRow.isSimulated,
      allowResubmit: parsedMeta.allowResubmit,
      submittedAtIso: latestRow.submittedAt ? latestRow.submittedAt.toISOString() : null,
      submittedAtLabel: latestRow.submittedAt ? formatKycWibDateTime(latestRow.submittedAt) : null,
      verifiedAtIso: latestRow.verifiedAt ? latestRow.verifiedAt.toISOString() : null,
      verifiedAtLabel: latestRow.verifiedAt ? formatKycWibDateTime(latestRow.verifiedAt) : null,
      sourceUpdatedAtIso: latestRow.sourceUpdatedAt
        ? latestRow.sourceUpdatedAt.toISOString()
        : null,
      sourceUpdatedAtLabel: latestRow.sourceUpdatedAt
        ? formatKycWibDateTime(latestRow.sourceUpdatedAt)
        : null,
      documents,
      events,
    };
  }

  return {
    sessionUser: {
      id: session.user.id,
      fullName: session.user.fullName,
      email: session.user.email,
      accountType: session.user.accountType,
    },
    partner: {
      code: KYC_DEFAULT_PARTNER.code,
      name: KYC_DEFAULT_PARTNER.name,
      isSimulated: KYC_DEFAULT_PARTNER.isSimulated,
    },
    consentVersion: KYC_CONSENT_VERSION,
    latestSubmission,
    submissionHistory: submissions.map((row) => ({
      id: row.id,
      referenceCode: row.referenceCode,
      submissionNumber: row.submissionNumber,
      status: normalizeKycStatus(row.status),
      submittedAtLabel: formatKycWibDateTime(row.submittedAt ?? row.createdAt),
      updatedAtLabel: formatKycWibDateTime(row.sourceUpdatedAt ?? row.updatedAt),
      reasonSafe: row.reasonSafe,
    })),
    hasQuarantinedCallbackWarning,
    isEligibleForTransactions: latestSubmission?.status === 'APPROVED',
    isSandboxSimulatorEnabled: isKycSandboxSimulatorEnabled(),
  };
}

/**
 * Memuat ruang kerja verifikasi KYC (PB-27) untuk pengguna yang sedang login.
 */
export async function getKycWorkspaceBySession(
  session: AuthenticatedSession,
  meta: KycRequestMeta = {}
): Promise<KycWorkspaceInitialState> {
  if (!isKycEligibleRole(session.user.accountType)) {
    await recordAuditEvent({
      actorUserId: session.user.id,
      subjectUserId: session.user.id,
      actorRole: session.user.accountType,
      action: KYC_AUDIT_ACTIONS.accessDenied,
      entityType: 'kyc_verification',
      entityId: session.user.id,
      eventCategory: 'DATA_ACCESS',
      outcome: 'DENIED',
      severity: 'WARNING',
      denialReason: 'ROLE_NOT_ELIGIBLE_FOR_INDIVIDUAL_KYC',
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
    }).catch(() => {});

    return {
      kind: 'role_not_allowed',
      sessionUser: {
        id: session.user.id,
        fullName: session.user.fullName,
        email: session.user.email,
        accountType: session.user.accountType,
      },
      message: M.roleNotAllowedMessage,
    };
  }

  try {
    const data = await buildKycWorkspaceData(session);
    return { kind: 'ready', data };
  } catch (error) {
    console.error(
      `[auth/kyc] load_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      kind: 'load_failed',
      message: 'Status verifikasi KYC belum dapat dimuat saat ini. Silakan coba lagi.',
    };
  }
}

/**
 * Mengajukan (atau mengajukan ulang) verifikasi identitas KYC ke mitra (PB-27).
 * - Mendukung idempotencyKey agar retry/double submit tidak membuat pengajuan ganda.
 * - Menyimpan NIK hanya dalam bentuk tersamarkan & hash (bukan plaintext).
 * - Mencatat riwayat pengajuan, KycVerificationEvent, AuditLog (PB-25), & notifikasi (PB-24).
 */
export async function submitKycApplicationBySession(
  session: AuthenticatedSession,
  input: KycSubmissionInput,
  meta: KycRequestMeta = {}
): Promise<SubmitKycActionResult> {
  if (!isKycEligibleRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: M.roleNotAllowedMessage,
    };
  }

  const now = new Date();
  const idempotencyKey = input.idempotencyKey?.trim() || null;

  // 1. Pemeriksaan idempotensi pengajuan (UF27 E & wf27)
  if (idempotencyKey) {
    const existingByKey = await prisma.kycVerification.findUnique({
      where: { idempotencyKey },
      select: { id: true, userId: true, technicalErrorCode: true },
    });

    if (existingByKey && existingByKey.userId === session.user.id) {
      const workspace = await buildKycWorkspaceData(session);
      return {
        ok: true,
        workspace,
        idempotentHit: true,
        hadTechnicalError: Boolean(existingByKey.technicalErrorCode),
        message: M.duplicatePendingNote,
      };
    }
  }

  // 2. Pemeriksaan status pengajuan terakhir pengguna
  const latestExisting = await prisma.kycVerification.findFirst({
    where: { userId: session.user.id, isLatest: true },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      submissionNumber: true,
      status: true,
      technicalErrorCode: true,
      correctionFieldsJson: true,
    },
  });

  if (latestExisting) {
    if (latestExisting.status === 'APPROVED') {
      return {
        ok: false,
        code: 'ALREADY_APPROVED',
        message: 'Verifikasi KYC Anda sudah dinyatakan berhasil.',
      };
    }

    if (latestExisting.status === 'PENDING' && !latestExisting.technicalErrorCode) {
      return {
        ok: false,
        code: 'PENDING_EXISTS',
        message: M.duplicatePendingNote,
      };
    }

    if (latestExisting.status === 'REJECTED') {
      const parsedMeta = parseCorrectionFieldsJson(latestExisting.correctionFieldsJson);
      if (!parsedMeta.allowResubmit) {
        return {
          ok: false,
          code: 'RESUBMIT_NOT_ALLOWED',
          message: M.resubmitNotAllowedNote,
        };
      }
    }
  }

  const submissionNumber = latestExisting ? latestExisting.submissionNumber + 1 : 1;
  const isResubmission = submissionNumber > 1;
  const referenceCode = generateKycReferenceCode();
  const externalRequestRef = generateExternalRequestRef();
  const maskedIdentityNumber = maskNik(input.nik);
  const identityNumberHash = hashIdentityNumber(input.nik);
  const docId = randomUUID();
  const safeFileName = sanitizeFileNameForVault(input.documentFileName);
  const storageRef = `vault://sandbox-kyc/${session.user.id}/${docId}/${safeFileName}`;
  const checksumSha256 =
    input.documentChecksumSha256 ||
    createHash('sha256')
      .update(`${session.user.id}:${safeFileName}:${input.documentFileSizeBytes}:${now.toISOString()}`)
      .digest('hex');
  const retentionExpiresAt = new Date(now.getTime() + RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const shouldSimulateTimeout = Boolean(input.simulateTimeout) && isKycSandboxSimulatorEnabled();
  const autoVerifyPrototype = isPrototypeModeEnabled() && !shouldSimulateTimeout;

  try {
    const created = await prisma.$transaction(async (tx) => {
      // Pertahankan riwayat pengajuan lama dengan menandai isLatest = false.
      await tx.kycVerification.updateMany({
        where: { userId: session.user.id, isLatest: true },
        data: { isLatest: false },
      });

      const kyc = await tx.kycVerification.create({
        data: {
          referenceCode,
          userId: session.user.id,
          idempotencyKey,
          submissionNumber,
          isLatest: true,
          kycProviderCode: KYC_DEFAULT_PARTNER.code,
          kycProviderName: KYC_DEFAULT_PARTNER.name,
          externalRequestRef,
          consentAccepted: true,
          consentVersion: KYC_CONSENT_VERSION,
          consentedAt: now,
          status: autoVerifyPrototype ? 'APPROVED' : 'PENDING',
          rawPartnerStatus: shouldSimulateTimeout
            ? 'TIMEOUT_UNCONFIRMED'
            : autoVerifyPrototype
              ? 'VERIFIED'
              : 'PENDING',
          technicalErrorCode: shouldSimulateTimeout ? 'PARTNER_TIMEOUT' : null,
          technicalErrorSummary: shouldSimulateTimeout ? M.timeoutBanner : null,
          reasonSafe: autoVerifyPrototype
            ? 'Verifikasi identitas disetujui secara otomatis pada mode prototipe.'
            : null,
          verifiedLegalName: input.fullName.trim(),
          maskedIdentityNumber,
          identityNumberHash,
          isSimulated: KYC_DEFAULT_PARTNER.isSimulated,
          submittedAt: now,
          verifiedAt: autoVerifyPrototype ? now : null,
          sourceUpdatedAt: now,
          lastReceivedAt: now,
        },
        select: {
          id: true,
          referenceCode: true,
        },
      });

      await tx.kycDocument.create({
        data: {
          id: docId,
          kycVerificationId: kyc.id,
          userId: session.user.id,
          documentType: input.documentType,
          storageRef,
          fileMimeType: input.documentMimeType.toLowerCase(),
          fileSizeBytes: input.documentFileSizeBytes,
          checksumSha256,
          maskedDocumentNumber: maskedIdentityNumber,
          verificationStatus: shouldSimulateTimeout
            ? 'UPLOADED'
            : autoVerifyPrototype
              ? 'VERIFIED'
              : 'SUBMITTED',
          retentionExpiresAt,
        },
      });

      await tx.kycVerificationEvent.create({
        data: {
          kycVerificationId: kyc.id,
          eventSource: shouldSimulateTimeout
            ? 'PARTNER_API'
            : autoVerifyPrototype
              ? 'SIMULATOR'
              : 'INTERNAL_ORCA',
          externalEventId: `sub-${kyc.id}-${submissionNumber}`,
          externalRequestRef,
          previousStatus: latestExisting ? normalizeKycStatus(latestExisting.status) : 'NOT_STARTED',
          newStatus: shouldSimulateTimeout
            ? 'ERROR'
            : autoVerifyPrototype
              ? 'APPROVED'
              : 'PENDING',
          rawPartnerStatus: shouldSimulateTimeout
            ? 'PARTNER_TIMEOUT'
            : autoVerifyPrototype
              ? 'VERIFIED'
              : 'PENDING',
          ingestionStatus: 'APPLIED',
          safeMessage: shouldSimulateTimeout
            ? 'Pengajuan tercatat, namun layanan mitra mengalami gangguan/timeout. Status tetap Menunggu.'
            : autoVerifyPrototype
              ? `Pengajuan KYC diverifikasi otomatis ${PROTOTYPE_AUTO_VERIFIED_NOTE}.`
              : isResubmission
                ? 'Pengajuan ulang KYC dikirim ke mitra untuk diperiksa.'
                : 'Pengajuan KYC dikirim ke mitra untuk diperiksa.',
          sanitizedPayloadJson: JSON.stringify({
            submissionNumber,
            documentType: input.documentType,
            maskedIdentityNumber,
            isSimulated: true,
            ...(autoVerifyPrototype ? { note: PROTOTYPE_AUTO_VERIFIED_NOTE } : {}),
          }),
          sourceUpdatedAt: now,
          receivedAt: now,
        },
      });

      // Jejak audit PB-25 tanpa menyimpan NIK mentah atau biner dokumen.
      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action: shouldSimulateTimeout
            ? KYC_AUDIT_ACTIONS.partnerUnavailable
            : autoVerifyPrototype
              ? KYC_AUDIT_ACTIONS.statusUpdated
              : isResubmission
                ? KYC_AUDIT_ACTIONS.resubmitted
                : KYC_AUDIT_ACTIONS.submitted,
          entityType: 'kyc_verification',
          entityId: kyc.id,
          eventCategory: shouldSimulateTimeout ? 'INTEGRATION' : 'CONSENT',
          outcome: shouldSimulateTimeout ? 'FAILED' : 'SUCCESS',
          severity: shouldSimulateTimeout ? 'WARNING' : 'INFO',
          metadata: {
            referenceCode: kyc.referenceCode,
            submissionNumber,
            consentVersion: KYC_CONSENT_VERSION,
            maskedIdentityNumber,
            documentType: input.documentType,
            providerCode: KYC_DEFAULT_PARTNER.code,
            isSimulated: true,
            ...(autoVerifyPrototype
              ? {
                  note: PROTOTYPE_AUTO_VERIFIED_NOTE,
                  prototypeAutoVerified: true,
                  status: 'APPROVED',
                  rawPartnerStatus: 'VERIFIED',
                }
              : {}),
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );

      return kyc;
    });

    // Kirim notifikasi PB-24 (non-blocking)
    await notifyKycEvent({
      recipientUserId: session.user.id,
      recipientRole: session.user.accountType,
      kycVerificationId: created.id,
      referenceCode: created.referenceCode,
      outcome: shouldSimulateTimeout
        ? 'pending'
        : autoVerifyPrototype
          ? 'approved'
          : 'submitted',
      partnerName: KYC_DEFAULT_PARTNER.shortName,
      idempotencyKey: `kyc:submit:${created.id}:${session.user.id}`,
    }).catch(() => {});

    const workspace = await buildKycWorkspaceData(session);

    return {
      ok: true,
      workspace,
      idempotentHit: false,
      hadTechnicalError: shouldSimulateTimeout,
      message: shouldSimulateTimeout
        ? M.timeoutBanner
        : autoVerifyPrototype
          ? 'Verifikasi identitas Anda telah disetujui dan berstatus Terverifikasi.'
          : 'Pengajuan verifikasi identitas Anda telah dikirim dan sedang menunggu pemeriksaan mitra.',
    };
  } catch (error) {
    console.error(
      `[auth/kyc] submit_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: 'Pengajuan KYC belum dapat disimpan saat ini. Silakan coba lagi.',
    };
  }
}

/**
 * Memproses simulasi callback / pembaruan status dari mitra KYC (PB-27):
 * - Mendukung PENDING, VERIFIED (dipetakan -> APPROVED), NEEDS_CORRECTION, REJECTED,
 *   TIMEOUT_ERROR (gangguan teknis terpisah; status tidak pernah jadi APPROVED),
 *   dan INVALID_CALLBACK (dikarantina di kyc_verification_events; status tidak berubah).
 * - Terintegrasi penuh dengan AuditLog (PB-25) dan Notifikasi (PB-24).
 */
export async function processKycPartnerCallbackBySession(
  session: AuthenticatedSession,
  input: KycPartnerCallbackInput,
  meta: KycRequestMeta = {}
): Promise<SimulateKycCallbackActionResult> {
  if (!isKycEligibleRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: M.roleNotAllowedMessage,
    };
  }

  if (!isKycSandboxSimulatorEnabled()) {
    return {
      ok: false,
      code: 'SIMULATOR_DISABLED',
      message: 'Simulator callback mitra KYC hanya tersedia pada mode development/sandbox.',
    };
  }

  const targetKyc = await prisma.kycVerification.findFirst({
    where: {
      userId: session.user.id,
      ...(input.kycVerificationId ? { id: input.kycVerificationId } : { isLatest: true }),
    },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      referenceCode: true,
      externalRequestRef: true,
      kycProviderName: true,
      status: true,
      verifiedLegalName: true,
    },
  });

  if (!targetKyc) {
    return {
      ok: false,
      code: 'NO_SUBMISSION',
      message: 'Belum ada pengajuan KYC aktif untuk diperbarui statusnya.',
    };
  }

  const now = new Date();
  const previousStatus = normalizeKycStatus(targetKyc.status);
  const externalEventId =
    input.externalEventId?.trim() || `sim-cb-${targetKyc.id.slice(0, 8)}-${randomBytes(4).toString('hex')}`;

  // 1. Cek duplikasi event callback (idempotensi webhook)
  const existingEvent = await prisma.kycVerificationEvent.findUnique({
    where: {
      eventSource_externalEventId: {
        eventSource: 'SIMULATOR',
        externalEventId,
      },
    },
    select: { id: true },
  });

  if (existingEvent) {
    const workspace = await buildKycWorkspaceData(session);
    return {
      ok: true,
      workspace,
      ingestionStatus: 'IGNORED_DUPLICATE',
      appliedStatus: previousStatus,
      hadTechnicalError: false,
      message: 'Pembaruan callback yang sama sudah pernah diproses sebelumnya.',
    };
  }

  // 2. Tangani callback tidak valid / signature atau referensi tidak cocok (UF27 F)
  const refMismatch =
    Boolean(input.externalRequestRef) &&
    input.externalRequestRef !== targetKyc.externalRequestRef;
  if (input.targetStatus === 'INVALID_CALLBACK' || refMismatch) {
    await prisma.$transaction(async (tx) => {
      await tx.kycVerificationEvent.create({
        data: {
          kycVerificationId: null, // Dikarantina tanpa mengubah status KycVerification
          eventSource: 'SIMULATOR',
          externalEventId,
          externalRequestRef: input.externalRequestRef || targetKyc.externalRequestRef,
          previousStatus,
          newStatus: previousStatus,
          rawPartnerStatus: 'UNVERIFIED_SIGNATURE_OR_REF',
          ingestionStatus: 'QUARANTINED_INVALID',
          safeMessage: M.invalidCallbackBanner,
          sanitizedPayloadJson: JSON.stringify({
            reason: refMismatch ? 'EXTERNAL_REF_MISMATCH' : 'INVALID_SIGNATURE',
            referenceCode: targetKyc.referenceCode,
          }),
          sourceUpdatedAt: now,
          receivedAt: now,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action: KYC_AUDIT_ACTIONS.callbackQuarantined,
          entityType: 'kyc_verification',
          entityId: targetKyc.id,
          eventCategory: 'SECURITY',
          outcome: 'DENIED',
          severity: 'WARNING',
          denialReason: refMismatch ? 'EXTERNAL_REF_MISMATCH' : 'INVALID_CALLBACK_SIGNATURE',
          metadata: {
            referenceCode: targetKyc.referenceCode,
            previousStatus,
            keptStatus: previousStatus,
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );
    });

    const workspace = await buildKycWorkspaceData(session);
    return {
      ok: true,
      workspace,
      ingestionStatus: 'QUARANTINED_INVALID',
      appliedStatus: previousStatus,
      hadTechnicalError: false,
      message: M.invalidCallbackBanner,
    };
  }

  // 3. Tangani gangguan teknis / timeout mitra (UF27 E — tidak boleh jadi APPROVED)
  if (input.targetStatus === 'TIMEOUT_ERROR') {
    const keptStatus: KycStatus = previousStatus === 'APPROVED' ? 'APPROVED' : 'PENDING';
    await prisma.$transaction(async (tx) => {
      if (previousStatus !== 'APPROVED') {
        await tx.kycVerification.update({
          where: { id: targetKyc.id },
          data: {
            technicalErrorCode: 'PARTNER_UNAVAILABLE',
            technicalErrorSummary: M.timeoutBanner,
            lastReceivedAt: now,
          },
        });
      }

      await tx.kycVerificationEvent.create({
        data: {
          kycVerificationId: targetKyc.id,
          eventSource: 'SIMULATOR',
          externalEventId,
          externalRequestRef: targetKyc.externalRequestRef,
          previousStatus,
          newStatus: 'ERROR',
          rawPartnerStatus: 'TIMEOUT_OR_UNAVAILABLE',
          ingestionStatus: 'APPLIED',
          safeMessage: M.timeoutBanner,
          sourceUpdatedAt: now,
          receivedAt: now,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action: KYC_AUDIT_ACTIONS.partnerUnavailable,
          entityType: 'kyc_verification',
          entityId: targetKyc.id,
          eventCategory: 'INTEGRATION',
          outcome: 'FAILED',
          severity: 'WARNING',
          metadata: {
            referenceCode: targetKyc.referenceCode,
            keptStatus,
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );
    });

    const workspace = await buildKycWorkspaceData(session);
    return {
      ok: true,
      workspace,
      ingestionStatus: 'APPLIED',
      appliedStatus: keptStatus,
      hadTechnicalError: true,
      message: M.timeoutBanner,
    };
  }

  // 4. Pemetaan status tervalidasi dari mitra KYC:
  // VERIFIED / APPROVED -> internal APPROVED (rawPartnerStatus tetap menyimpan status asli mitra).
  let nextStatus: KycStatus;
  let rawPartnerStatus: string;
  let nextDocStatus: KycDocumentVerificationStatus;
  let reasonSafe: string | null = null;
  let correctionItems: string[] = [];
  let allowResubmit = true;
  let eventMessage: string;
  let notifOutcome: 'pending' | 'approved' | 'needs_correction' | 'rejected';

  switch (input.targetStatus) {
    case 'VERIFIED':
    case 'APPROVED':
      nextStatus = 'APPROVED';
      rawPartnerStatus = input.targetStatus === 'VERIFIED' ? 'VERIFIED' : 'APPROVED';
      nextDocStatus = 'VERIFIED';
      eventMessage = 'Disetujui mitra KYC (mode simulasi).';
      notifOutcome = 'approved';
      break;
    case 'NEEDS_CORRECTION':
      nextStatus = 'NEEDS_CORRECTION';
      rawPartnerStatus = 'NEEDS_CORRECTION';
      nextDocStatus = 'NEEDS_CORRECTION';
      correctionItems =
        input.correctionFields && input.correctionFields.length > 0
          ? input.correctionFields
          : [
              'Foto dokumen identitas terlihat buram atau terpotong.',
              'Pastikan seluruh sisi dokumen dan angka NIK terlihat jelas.',
            ];
      reasonSafe =
        input.reasonSafe?.trim() ||
        'Foto dokumen identitas perlu diperbarui agar terbaca jelas oleh mitra.';
      eventMessage = 'Mitra meminta perbaikan data atau dokumen identitas.';
      notifOutcome = 'needs_correction';
      break;
    case 'REJECTED':
      nextStatus = 'REJECTED';
      rawPartnerStatus = 'REJECTED';
      nextDocStatus = 'REJECTED';
      allowResubmit = input.allowResubmit ?? true;
      reasonSafe =
        input.reasonSafe?.trim() ||
        'Data identitas tidak memenuhi ketentuan verifikasi mitra.';
      eventMessage = allowResubmit
        ? 'Ditolak oleh mitra KYC (pengajuan ulang diizinkan sesuai kebijakan).'
        : 'Ditolak oleh mitra KYC (pengajuan ulang tidak tersedia).';
      notifOutcome = 'rejected';
      break;
    case 'PENDING':
    default:
      nextStatus = 'PENDING';
      rawPartnerStatus = 'PENDING';
      nextDocStatus = 'SUBMITTED';
      eventMessage = 'Pengajuan sedang dalam antrean pemeriksaan mitra KYC.';
      notifOutcome = 'pending';
      break;
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.kycVerification.update({
        where: { id: targetKyc.id },
        data: {
          status: nextStatus,
          rawPartnerStatus,
          technicalErrorCode: null,
          technicalErrorSummary: null,
          correctionFieldsJson: serializeCorrectionFieldsJson(correctionItems, allowResubmit),
          reasonSafe,
          verifiedAt: nextStatus === 'APPROVED' ? now : null,
          sourceUpdatedAt: now,
          lastReceivedAt: now,
        },
      });

      await tx.kycDocument.updateMany({
        where: { kycVerificationId: targetKyc.id },
        data: {
          verificationStatus: nextDocStatus,
          rejectionReasonSafe:
            nextStatus === 'NEEDS_CORRECTION' || nextStatus === 'REJECTED' ? reasonSafe : null,
        },
      });

      await tx.kycVerificationEvent.create({
        data: {
          kycVerificationId: targetKyc.id,
          eventSource: 'SIMULATOR',
          externalEventId,
          externalRequestRef: targetKyc.externalRequestRef,
          previousStatus,
          newStatus: nextStatus,
          rawPartnerStatus,
          ingestionStatus: 'APPLIED',
          safeMessage: eventMessage,
          sanitizedPayloadJson: JSON.stringify({
            rawPartnerStatus,
            nextStatus,
            allowResubmit,
            hasCorrections: correctionItems.length > 0,
            isSimulated: true,
          }),
          sourceUpdatedAt: now,
          receivedAt: now,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action: KYC_AUDIT_ACTIONS.statusUpdated,
          entityType: 'kyc_verification',
          entityId: targetKyc.id,
          eventCategory: 'SECURITY',
          outcome: 'SUCCESS',
          severity: nextStatus === 'REJECTED' ? 'WARNING' : 'INFO',
          metadata: {
            referenceCode: targetKyc.referenceCode,
            previousStatus,
            newStatus: nextStatus,
            rawPartnerStatus,
            allowResubmit,
            isSimulated: true,
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );
    });

    // Kirim notifikasi perubahan status KYC via PB-24 (non-blocking)
    await notifyKycEvent({
      recipientUserId: session.user.id,
      recipientRole: session.user.accountType,
      kycVerificationId: targetKyc.id,
      referenceCode: targetKyc.referenceCode,
      outcome: notifOutcome,
      partnerName: KYC_DEFAULT_PARTNER.shortName,
      safeReason: reasonSafe,
      idempotencyKey: `kyc:cb:${externalEventId}:${session.user.id}`,
    }).catch(() => {});

    const workspace = await buildKycWorkspaceData(session);

    return {
      ok: true,
      workspace,
      ingestionStatus: 'APPLIED',
      appliedStatus: nextStatus,
      hadTechnicalError: false,
      message:
        nextStatus === 'APPROVED'
          ? `Verifikasi identitas Anda dinyatakan berhasil oleh ${KYC_DEFAULT_PARTNER.shortName}.`
          : eventMessage,
    };
  } catch (error) {
    console.error(
      `[auth/kyc] callback_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'CALLBACK_FAILED',
      message: 'Pembaruan status KYC belum dapat diproses saat ini.',
    };
  }
}

/** Memuat ulang status KYC terkini dari database untuk sesi aktif. */
export async function reloadKycStatusBySession(
  session: AuthenticatedSession
): Promise<ReloadKycStatusActionResult> {
  if (!isKycEligibleRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: M.roleNotAllowedMessage,
    };
  }

  try {
    const workspace = await buildKycWorkspaceData(session);
    return {
      ok: true,
      workspace,
      message: 'Status verifikasi KYC terbaru telah dimuat.',
    };
  } catch {
    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: 'Status verifikasi KYC belum dapat diperbarui. Silakan coba lagi.',
    };
  }
}
