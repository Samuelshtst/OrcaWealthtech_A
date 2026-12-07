import 'server-only';
import { createHmac, randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { formatKycWibDateTime } from '@/modules/auth/constants/kyc';
import type { KycStatus } from '@/modules/auth/types/kyc';
import type { AuthenticatedSession } from '@/modules/auth/types/login';
import { notifyInvestorAccountEvent } from '@/modules/notifications/server';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  isPrototypeModeEnabled,
  PROTOTYPE_AUTO_VERIFIED_NOTE,
} from '@/shared/lib/prototype-mode';
import {
  INVESTOR_ACCOUNT_AUDIT_ACTIONS,
  INVESTOR_ACCOUNT_CONSENT_VERSION,
  INVESTOR_ACCOUNT_COPY as C,
  INVESTOR_ACCOUNT_PATH,
  maskInvestorAccountRef,
} from '../constants/investor-account';
import type {
  InvestorAccountCallbackInput,
  InvestorAccountRequestInput,
} from '../schemas/investor-account-schema';
import type {
  InvestorAccountEligibilityCheck,
  InvestorAccountKycSnapshot,
  InvestorAccountLinkMode,
  InvestorAccountLinkSummary,
  InvestorAccountOwnershipStatus,
  InvestorAccountPartnerOption,
  InvestorAccountRequestSummary,
  InvestorAccountStatus,
  InvestorAccountWorkspaceData,
  InvestorAccountWorkspaceInitialState,
  ReloadInvestorAccountActionResult,
  SimulateInvestorAccountCallbackActionResult,
  SubmitInvestorAccountActionResult,
} from '../types/investor-account';
import { ensureRdpuCatalogSeeded } from './rdpu-seed';

export interface InvestorAccountRequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

/**
 * Mode simulator mitra akun investor aktif di development/sandbox.
 * Dapat dimatikan eksplisit melalui ORCA_INVESTOR_SIMULATOR_MODE=false.
 */
export function isInvestorAccountSandboxSimulatorEnabled(): boolean {
  if (process.env.ORCA_INVESTOR_SIMULATOR_MODE === 'false') return false;
  if (process.env.ORCA_INVESTOR_SIMULATOR_MODE === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

function isInvestorEligibleRole(role: string): role is 'employee' | 'individual' {
  return role === 'employee' || role === 'individual';
}

function getSidHashPepper(): string {
  return (
    process.env.SID_HASH_PEPPER?.trim() ||
    process.env.KYC_HASH_PEPPER?.trim() ||
    process.env.JWT_SECRET?.trim() ||
    'orca-sid-dev-pepper'
  );
}

/** Hash satu arah nomor SID (HMAC-SHA256) agar nomor SID mentah tidak pernah disimpan bebas. */
export function hashInvestorSidNumber(rawSid: string): string {
  const normalized = rawSid.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return createHmac('sha256', getSidHashPepper())
    .update(`orca:investor:sid:v1:${normalized}`)
    .digest('hex');
}

function generateRequestReferenceCode(): string {
  const year = new Date().getUTCFullYear();
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  return `INV-${year}-${suffix}`;
}

function generateExternalRequestRef(): string {
  return `SIM-INVREQ-${randomBytes(4).toString('hex').toUpperCase()}`;
}

function generateSimulatedInvestorIdRef(): string {
  const digits = String(Math.floor(100000 + randomBytes(3).readUIntBE(0, 3) % 900000));
  return `SIM-SID-${digits}`;
}

function generateSimulatedIfuaRef(): string {
  return `IFUA-SIM-${randomBytes(3).toString('hex').toUpperCase()}`;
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

function normalizeInvestorStatus(value: string | null | undefined): InvestorAccountStatus {
  switch (value) {
    case 'NOT_STARTED':
    case 'PENDING':
    case 'ACTIVE':
    case 'NEEDS_ACTION':
    case 'REJECTED':
    case 'ERROR':
      return value;
    case 'PENDING_VERIFICATION':
      return 'PENDING';
    case 'REVOKED':
    case 'SUSPENDED':
      return 'REJECTED';
    default:
      return 'NOT_STARTED';
  }
}

function normalizeLinkMode(value: string | null | undefined): InvestorAccountLinkMode {
  return value === 'LINK_EXISTING' ? 'LINK_EXISTING' : 'OPEN_NEW';
}

function normalizeOwnershipStatus(
  value: string | null | undefined
): InvestorAccountOwnershipStatus {
  switch (value) {
    case 'MATCHED':
    case 'MISMATCH':
    case 'DUPLICATE_OWNERSHIP_CONFLICT':
      return value;
    default:
      return 'PENDING';
  }
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

/**
 * Mengkodekan referensi pengaitan SID eksisting secara aman (tanpa plaintext SID)
 * ke kolom `returnedExternalInvestorRef` agar callback aktivasi dapat menjaga keunikan hash & 4 digit terakhir.
 */
function encodePendingSidToken(rawSid: string): { token: string; sidHash: string; masked: string } {
  const cleaned = rawSid.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const tail = cleaned.slice(-4) || '0000';
  const sidHash = hashInvestorSidNumber(cleaned);
  return {
    token: `SIDHASH:${tail}:${sidHash}`,
    sidHash,
    masked: maskInvestorAccountRef(cleaned, 'SID'),
  };
}

function decodePendingSidToken(
  token: string | null | undefined
): { tail: string; sidHash: string } | null {
  if (!token || !token.startsWith('SIDHASH:')) return null;
  const parts = token.split(':');
  if (parts.length !== 3 || !parts[1] || !parts[2]) return null;
  return { tail: parts[1], sidHash: parts[2] };
}

function formatReturnedRefForDisplay(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const decoded = decodePendingSidToken(raw);
  if (decoded) {
    return `SID ••••${decoded.tail}`;
  }
  return maskInvestorAccountRef(raw, 'INV');
}

async function evaluateUserKycSnapshot(
  userId: string,
  userFullName: string
): Promise<InvestorAccountKycSnapshot> {
  const latestKyc = await prisma.kycVerification.findFirst({
    where: { userId, isLatest: true },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      referenceCode: true,
      status: true,
      rawPartnerStatus: true,
      verifiedLegalName: true,
      maskedIdentityNumber: true,
      verifiedAt: true,
    },
  });

  if (!latestKyc) {
    return {
      isEligible: false,
      kycVerificationId: null,
      referenceCode: null,
      status: 'NOT_STARTED',
      rawPartnerStatus: null,
      verifiedLegalName: null,
      maskedIdentityNumber: null,
      verifiedAtLabel: null,
      dataMismatches: [],
    };
  }

  const status = normalizeKycStatus(latestKyc.status);
  const isEligible = status === 'APPROVED';
  const dataMismatches: string[] = [];

  if (isEligible) {
    const profileNameNorm = userFullName.trim().replace(/\s+/g, ' ').toLowerCase();
    const kycNameNorm = (latestKyc.verifiedLegalName ?? '')
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();

    if (!kycNameNorm) {
      dataMismatches.push('Nama sesuai identitas pada hasil KYC belum tersedia.');
    } else if (profileNameNorm !== kycNameNorm) {
      dataMismatches.push('Nama di profil akun berbeda dari nama pada hasil verifikasi KYC.');
    }

    if (!latestKyc.maskedIdentityNumber) {
      dataMismatches.push('Nomor identitas terverifikasi dari KYC belum tersedia.');
    }
  }

  return {
    isEligible,
    kycVerificationId: latestKyc.id,
    referenceCode: latestKyc.referenceCode,
    status,
    rawPartnerStatus: latestKyc.rawPartnerStatus,
    verifiedLegalName: latestKyc.verifiedLegalName,
    maskedIdentityNumber: latestKyc.maskedIdentityNumber,
    verifiedAtLabel: latestKyc.verifiedAt ? formatKycWibDateTime(latestKyc.verifiedAt) : null,
    dataMismatches,
  };
}

/**
 * Helper lintas modul (PB-29 & PB-31):
 * memeriksa apakah pengguna memiliki akun investor berstatus ACTIVE (opsional untuk partner tertentu).
 */
export async function checkUserInvestorAccountEligibility(
  userId: string,
  partnerId?: string
): Promise<InvestorAccountEligibilityCheck> {
  const link = await prisma.partnerAccountLink.findFirst({
    where: {
      userId,
      linkStatus: 'ACTIVE',
      ...(partnerId ? { partnerId } : {}),
    },
    orderBy: [{ verifiedAt: 'desc' }, { updatedAt: 'desc' }],
    include: {
      partner: {
        select: { id: true, name: true },
      },
    },
  });

  if (link) {
    return {
      isEligible: true,
      status: 'ACTIVE',
      activeLinkId: link.id,
      partnerId: link.partnerId,
      partnerName: link.partner.name,
      maskedAccountLabel:
        link.maskedAccountLabel || maskInvestorAccountRef(link.externalInvestorIdRef, 'INV'),
      message: 'Akun investor Anda aktif dan terhubung dengan mitra.',
      actionPath: INVESTOR_ACCOUNT_PATH,
    };
  }

  const latestRequest = await prisma.investorAccountRequest.findFirst({
    where: {
      userId,
      ...(partnerId ? { partnerId } : {}),
    },
    orderBy: { createdAt: 'desc' },
    select: { status: true },
  });

  return {
    isEligible: false,
    status: latestRequest ? normalizeInvestorStatus(latestRequest.status) : 'NOT_STARTED',
    activeLinkId: null,
    partnerId: partnerId ?? null,
    partnerName: null,
    maskedAccountLabel: null,
    message:
      'Akun investor Anda belum aktif. Selesaikan pembukaan atau pengaitan akun investor terlebih dahulu.',
    actionPath: INVESTOR_ACCOUNT_PATH,
  };
}

async function buildInvestorAccountWorkspaceData(
  session: AuthenticatedSession,
  preferredPartnerId?: string | null
): Promise<InvestorAccountWorkspaceData> {
  await ensureRdpuCatalogSeeded(prisma);

  const [dbUser, verifiedPartners, links, requests] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { fullName: true, email: true, accountType: true },
    }),
    prisma.investmentPartner.findMany({
      where: {
        verificationStatus: 'verified',
        isActive: true,
      },
      orderBy: [{ code: 'asc' }],
      select: {
        id: true,
        code: true,
        name: true,
        licenseAuthority: true,
        licenseNumber: true,
      },
    }),
    prisma.partnerAccountLink.findMany({
      where: { userId: session.user.id },
      orderBy: [{ verifiedAt: 'desc' }, { updatedAt: 'desc' }],
      include: {
        partner: {
          select: { code: true, name: true },
        },
      },
    }),
    prisma.investorAccountRequest.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: {
        partner: {
          select: { code: true, name: true },
        },
      },
    }),
  ]);

  const effectiveFullName = dbUser?.fullName ?? session.user.fullName;
  const kyc = await evaluateUserKycSnapshot(session.user.id, effectiveFullName);

  const partners: InvestorAccountPartnerOption[] = verifiedPartners.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    licenseAuthority: p.licenseAuthority,
    licenseNumber: p.licenseNumber,
    supportsOpenNew: true,
    supportsLinkExisting: true,
    isSimulated: true,
  }));

  const activeLinks: InvestorAccountLinkSummary[] = links
    .filter((link) => normalizeInvestorStatus(link.linkStatus) === 'ACTIVE')
    .map((link) => ({
      id: link.id,
      partnerId: link.partnerId,
      partnerCode: link.partner.code,
      partnerName: link.partner.name,
      linkMode: normalizeLinkMode(link.linkMode),
      linkStatus: normalizeInvestorStatus(link.linkStatus),
      rawPartnerStatus: link.rawPartnerStatus,
      maskedAccountLabel:
        link.maskedAccountLabel || maskInvestorAccountRef(link.externalInvestorIdRef, 'INV'),
      externalInvestorIdRef: maskInvestorAccountRef(link.externalInvestorIdRef, 'INV'),
      ifuaRef: link.ifuaRef,
      statusReasonSafe: link.statusReasonSafe,
      isSimulated: link.isSimulated,
      verifiedAtIso: link.verifiedAt ? link.verifiedAt.toISOString() : null,
      verifiedAtLabel: link.verifiedAt ? formatKycWibDateTime(link.verifiedAt) : null,
      createdAtIso: link.createdAt.toISOString(),
      createdAtLabel: formatKycWibDateTime(link.createdAt),
    }));

  const requestHistory: InvestorAccountRequestSummary[] = requests.map((req) => ({
    id: req.id,
    referenceCode: req.referenceCode,
    partnerId: req.partnerId,
    partnerCode: req.partner.code,
    partnerName: req.partner.name,
    requestType: normalizeLinkMode(req.requestType),
    status: normalizeInvestorStatus(req.status),
    rawPartnerStatus: req.rawPartnerStatus,
    externalRequestRef: req.externalRequestRef,
    returnedExternalInvestorRef: formatReturnedRefForDisplay(req.returnedExternalInvestorRef),
    ownershipValidationStatus: normalizeOwnershipStatus(req.ownershipValidationStatus),
    isSimulated: req.isSimulated,
    safeErrorCode: req.safeErrorCode,
    statusReasonSafe: req.statusReasonSafe,
    allowResubmit: req.safeErrorCode !== 'RESUBMIT_FORBIDDEN',
    submittedAtIso: req.submittedAt ? req.submittedAt.toISOString() : null,
    submittedAtLabel: req.submittedAt ? formatKycWibDateTime(req.submittedAt) : null,
    completedAtIso: req.completedAt ? req.completedAt.toISOString() : null,
    completedAtLabel: req.completedAt ? formatKycWibDateTime(req.completedAt) : null,
    updatedAtLabel: formatKycWibDateTime(req.sourceUpdatedAt ?? req.updatedAt),
  }));

  const latestRequest = requestHistory[0] ?? null;

  let overallStatus: InvestorAccountStatus = 'NOT_STARTED';
  if (activeLinks.length > 0) {
    overallStatus = 'ACTIVE';
  } else if (latestRequest) {
    overallStatus = latestRequest.status;
  }

  const selectedPartnerId =
    (preferredPartnerId && partners.some((p) => p.id === preferredPartnerId)
      ? preferredPartnerId
      : null) ??
    activeLinks[0]?.partnerId ??
    latestRequest?.partnerId ??
    partners[0]?.id ??
    null;

  return {
    sessionUser: {
      id: session.user.id,
      fullName: effectiveFullName,
      email: dbUser?.email ?? session.user.email,
      accountType: session.user.accountType,
    },
    kyc,
    partners,
    selectedPartnerId,
    consentVersion: INVESTOR_ACCOUNT_CONSENT_VERSION,
    activeLinks,
    latestRequest,
    requestHistory,
    overallStatus,
    hasInvalidResponseWarning: latestRequest?.safeErrorCode === 'INVALID_PARTNER_RESPONSE',
    isSandboxSimulatorEnabled: isInvestorAccountSandboxSimulatorEnabled(),
  };
}

/**
 * Memuat ruang kerja PB-28 (/akun-investor atau /akun-investor/[id]).
 * Memverifikasi peran dan kepemilikan akun investor (AC-5) di server.
 */
export async function getInvestorAccountWorkspaceBySession(
  session: AuthenticatedSession,
  options: {
    targetAccountId?: string | null;
    preferredPartnerId?: string | null;
    meta?: InvestorAccountRequestMeta;
  } = {}
): Promise<InvestorAccountWorkspaceInitialState> {
  const sessionSummary = {
    id: session.user.id,
    fullName: session.user.fullName,
    email: session.user.email,
    accountType: session.user.accountType,
  };

  if (!isInvestorEligibleRole(session.user.accountType)) {
    await recordAuditEvent({
      actorUserId: session.user.id,
      subjectUserId: session.user.id,
      actorRole: session.user.accountType,
      action: INVESTOR_ACCOUNT_AUDIT_ACTIONS.accessDenied,
      entityType: 'investor_account_request',
      entityId: session.user.id,
      eventCategory: 'DATA_ACCESS',
      outcome: 'DENIED',
      severity: 'WARNING',
      denialReason: 'ROLE_NOT_ELIGIBLE_FOR_INVESTOR_ACCOUNT',
      ipAddress: options.meta?.ipAddress ?? null,
      userAgent: options.meta?.userAgent ?? null,
    }).catch(() => {});

    return {
      kind: 'role_not_allowed',
      sessionUser: sessionSummary,
      message: C.roleNotAllowedMessage,
    };
  }

  // AC-5: Perlindungan kepemilikan akun investor lintas pengguna
  const targetId = options.targetAccountId?.trim();
  if (targetId) {
    const [linkRecord, requestRecord] = await Promise.all([
      prisma.partnerAccountLink.findUnique({
        where: { id: targetId },
        select: { id: true, userId: true },
      }),
      prisma.investorAccountRequest.findUnique({
        where: { id: targetId },
        select: { id: true, userId: true },
      }),
    ]);

    const matched = linkRecord ?? requestRecord;
    if (!matched || matched.userId !== session.user.id) {
      await recordAuditEvent({
        actorUserId: session.user.id,
        subjectUserId: matched?.userId ?? session.user.id,
        actorRole: session.user.accountType,
        action: INVESTOR_ACCOUNT_AUDIT_ACTIONS.accessDenied,
        entityType: linkRecord ? 'partner_account_link' : 'investor_account_request',
        entityId: targetId,
        eventCategory: 'SECURITY',
        outcome: 'DENIED',
        severity: 'WARNING',
        denialReason: matched ? 'NOT_RESOURCE_OWNER' : 'RESOURCE_NOT_FOUND_OR_FORBIDDEN',
        ipAddress: options.meta?.ipAddress ?? null,
        userAgent: options.meta?.userAgent ?? null,
      }).catch(() => {});

      return {
        kind: 'forbidden',
        sessionUser: sessionSummary,
        message: C.forbiddenMessage,
      };
    }
  }

  try {
    const data = await buildInvestorAccountWorkspaceData(session, options.preferredPartnerId);
    return { kind: 'ready', data };
  } catch (error) {
    console.error(
      `[investment/investor-account] load_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      kind: 'load_failed',
      sessionUser: sessionSummary,
      message: 'Status akun investor belum dapat dimuat saat ini. Silakan coba lagi.',
    };
  }
}

/**
 * Mengajukan pembukaan akun investor baru atau pengaitan akun investor/SID eksisting (PB-28).
 * - Memvalidasi prasyarat KYC APPROVED (PB-27) & kesesuaian data profil.
 * - Mencegah duplikasi lewat idempotencyKey dan konflik kepemilikan SID lintas pengguna.
 * - Status awal selalu PENDING (AC-3), tidak pernah langsung ACTIVE sebelum respons mitra.
 */
export async function submitInvestorAccountRequestBySession(
  session: AuthenticatedSession,
  input: InvestorAccountRequestInput,
  meta: InvestorAccountRequestMeta = {}
): Promise<SubmitInvestorAccountActionResult> {
  if (!isInvestorEligibleRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: C.roleNotAllowedMessage,
    };
  }

  await ensureRdpuCatalogSeeded(prisma);

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, fullName: true },
  });
  const effectiveFullName = dbUser?.fullName ?? session.user.fullName;

  // 1. Pemeriksaan prasyarat KYC VERIFIED (APPROVED) dari PB-27
  const kyc = await evaluateUserKycSnapshot(session.user.id, effectiveFullName);
  if (!kyc.isEligible || !kyc.kycVerificationId) {
    return {
      ok: false,
      code: 'KYC_NOT_ELIGIBLE',
      message: C.kycBlockedDescription,
    };
  }

  // 2. Pemeriksaan konsistensi data profil vs data KYC (UF28 B)
  if (kyc.dataMismatches.length > 0) {
    return {
      ok: false,
      code: 'DATA_MISMATCH',
      message: C.dataMismatchBanner,
      dataMismatches: kyc.dataMismatches,
    };
  }

  // 3. Pemeriksaan idempotensi permintaan (UF28 H)
  const idempotencyKey = input.idempotencyKey?.trim() || null;
  if (idempotencyKey) {
    const existingByKey = await prisma.investorAccountRequest.findUnique({
      where: { idempotencyKey },
      select: {
        id: true,
        userId: true,
        referenceCode: true,
        partnerId: true,
        safeErrorCode: true,
      },
    });

    if (existingByKey && existingByKey.userId === session.user.id) {
      const workspace = await buildInvestorAccountWorkspaceData(session, existingByKey.partnerId);
      return {
        ok: true,
        workspace,
        requestId: existingByKey.id,
        referenceCode: existingByKey.referenceCode,
        idempotentHit: true,
        hadTechnicalError: existingByKey.safeErrorCode === 'PARTNER_TIMEOUT',
        message: C.duplicatePendingNote,
      };
    }
  }

  // 4. Validasi mitra investasi berizin
  const partner = await prisma.investmentPartner.findFirst({
    where: {
      id: input.partnerId,
      verificationStatus: 'verified',
      isActive: true,
    },
    select: { id: true, code: true, name: true },
  });

  if (!partner) {
    return {
      ok: false,
      code: 'PARTNER_UNAVAILABLE',
      message: 'Mitra investasi yang dipilih tidak tersedia atau belum terverifikasi.',
      fieldErrors: {
        partnerId: 'Pilih mitra investasi berizin yang tersedia.',
      },
    };
  }

  // 5. Cegah duplikasi akun aktif atau pengajuan menunggu pada mitra yang sama
  const [existingActiveLink, latestPartnerRequest] = await Promise.all([
    prisma.partnerAccountLink.findFirst({
      where: {
        userId: session.user.id,
        partnerId: partner.id,
        linkStatus: 'ACTIVE',
      },
      select: { id: true },
    }),
    prisma.investorAccountRequest.findFirst({
      where: {
        userId: session.user.id,
        partnerId: partner.id,
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        status: true,
        safeErrorCode: true,
      },
    }),
  ]);

  if (existingActiveLink) {
    return {
      ok: false,
      code: 'ALREADY_ACTIVE',
      message: `Akun investor Anda sudah aktif dan terhubung dengan ${partner.name}.`,
    };
  }

  if (
    latestPartnerRequest &&
    latestPartnerRequest.status === 'PENDING' &&
    latestPartnerRequest.safeErrorCode !== 'PARTNER_TIMEOUT'
  ) {
    return {
      ok: false,
      code: 'PENDING_EXISTS',
      message: C.duplicatePendingNote,
    };
  }

  if (
    latestPartnerRequest &&
    latestPartnerRequest.status === 'REJECTED' &&
    latestPartnerRequest.safeErrorCode === 'RESUBMIT_FORBIDDEN'
  ) {
    return {
      ok: false,
      code: 'RESUBMIT_NOT_ALLOWED',
      message: C.resubmitNotAllowedNote,
    };
  }

  // 6. Untuk LINK_EXISTING: cek konflik kepemilikan SID lintas pengguna (UF28 F & AC-5)
  let pendingSidToken: string | null = null;
  let maskedSidForAudit: string | null = null;

  if (input.requestType === 'LINK_EXISTING') {
    const rawSid = input.existingSidNumber?.trim() ?? '';
    const encoded = encodePendingSidToken(rawSid);
    pendingSidToken = encoded.token;
    maskedSidForAudit = encoded.masked;

    const conflictingLink = await prisma.partnerAccountLink.findFirst({
      where: {
        partnerId: partner.id,
        sidNumberHash: encoded.sidHash,
        userId: { not: session.user.id },
      },
      select: { id: true },
    });

    if (conflictingLink) {
      await recordAuditEvent({
        actorUserId: session.user.id,
        subjectUserId: session.user.id,
        actorRole: session.user.accountType,
        action: INVESTOR_ACCOUNT_AUDIT_ACTIONS.ownershipConflict,
        entityType: 'partner_account_link',
        entityId: partner.id,
        eventCategory: 'SECURITY',
        outcome: 'DENIED',
        severity: 'WARNING',
        denialReason: 'SID_ALREADY_LINKED_TO_ANOTHER_ACCOUNT',
        metadata: {
          partnerCode: partner.code,
          maskedSid: encoded.masked,
        },
        ipAddress: meta.ipAddress ?? null,
        userAgent: meta.userAgent ?? null,
      }).catch(() => {});

      return {
        ok: false,
        code: 'OWNERSHIP_CONFLICT',
        message: C.ownershipConflictBanner,
      };
    }
  }

  const now = new Date();
  const referenceCode = generateRequestReferenceCode();
  const externalRequestRef = generateExternalRequestRef();
  const shouldSimulateTimeout =
    Boolean(input.simulateTimeout) && isInvestorAccountSandboxSimulatorEnabled();
  const autoActivatePrototype = isPrototypeModeEnabled() && !shouldSimulateTimeout;

  try {
    let activatedMaskedLabel: string | null = null;

    const created = await prisma.$transaction(async (tx) => {
      if (autoActivatePrototype) {
        const decodedSid = decodePendingSidToken(pendingSidToken);
        const externalInvestorIdRef = decodedSid
          ? `SIM-LINK-${decodedSid.sidHash.slice(0, 8).toUpperCase()}-${decodedSid.tail}`
          : generateSimulatedInvestorIdRef();
        const sidHash = decodedSid
          ? decodedSid.sidHash
          : hashInvestorSidNumber(externalInvestorIdRef);
        const maskedLabel = decodedSid
          ? `SID ••••${decodedSid.tail}`
          : maskInvestorAccountRef(externalInvestorIdRef, 'INV');
        const ifuaRef = generateSimulatedIfuaRef();
        activatedMaskedLabel = maskedLabel;

        const link = await tx.partnerAccountLink.upsert({
          where: {
            userId_partnerId: {
              userId: session.user.id,
              partnerId: partner.id,
            },
          },
          update: {
            kycVerificationId: kyc.kycVerificationId!,
            externalInvestorIdRef,
            maskedAccountLabel: maskedLabel,
            linkMode: input.requestType,
            sidNumberHash: sidHash,
            ifuaRef,
            linkStatus: 'ACTIVE',
            rawPartnerStatus: 'ACTIVE_VERIFIED',
            statusReasonSafe: null,
            isSimulated: true,
            consentVersion: INVESTOR_ACCOUNT_CONSENT_VERSION,
            consentedAt: now,
            accessScopeGranted: true,
            verifiedAt: now,
            revokedAt: null,
          },
          create: {
            userId: session.user.id,
            partnerId: partner.id,
            kycVerificationId: kyc.kycVerificationId!,
            externalInvestorIdRef,
            maskedAccountLabel: maskedLabel,
            linkMode: input.requestType,
            sidNumberHash: sidHash,
            ifuaRef,
            linkStatus: 'ACTIVE',
            rawPartnerStatus: 'ACTIVE_VERIFIED',
            statusReasonSafe: null,
            isSimulated: true,
            consentVersion: INVESTOR_ACCOUNT_CONSENT_VERSION,
            consentedAt: now,
            accessScopeGranted: true,
            verifiedAt: now,
          },
          select: { id: true },
        });

        const req = await tx.investorAccountRequest.create({
          data: {
            referenceCode,
            userId: session.user.id,
            partnerId: partner.id,
            kycVerificationId: kyc.kycVerificationId!,
            partnerAccountLinkId: link.id,
            requestType: input.requestType,
            idempotencyKey,
            consentAccepted: true,
            consentVersion: INVESTOR_ACCOUNT_CONSENT_VERSION,
            consentedAt: now,
            status: 'ACTIVE',
            rawPartnerStatus: 'ACTIVE_VERIFIED',
            externalRequestRef,
            returnedExternalInvestorRef: externalInvestorIdRef,
            ownershipValidationStatus: 'MATCHED',
            isSimulated: true,
            safeErrorCode: null,
            statusReasonSafe: null,
            submittedAt: now,
            completedAt: now,
            sourceUpdatedAt: now,
            lastReceivedAt: now,
          },
          select: {
            id: true,
            referenceCode: true,
          },
        });

        await recordAuditEvent(
          {
            actorUserId: session.user.id,
            subjectUserId: session.user.id,
            actorRole: session.user.accountType,
            action: INVESTOR_ACCOUNT_AUDIT_ACTIONS.activated,
            entityType: 'partner_account_link',
            entityId: link.id,
            eventCategory: 'INTEGRATION',
            outcome: 'SUCCESS',
            severity: 'INFO',
            metadata: {
              note: PROTOTYPE_AUTO_VERIFIED_NOTE,
              prototypeAutoVerified: true,
              requestId: req.id,
              referenceCode: req.referenceCode,
              partnerCode: partner.code,
              requestType: input.requestType,
              consentVersion: INVESTOR_ACCOUNT_CONSENT_VERSION,
              maskedAccountLabel: maskedLabel,
              maskedSid: maskedSidForAudit,
              status: 'ACTIVE',
              isSimulated: true,
            },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null,
          },
          tx
        );

        return req;
      }

      const req = await tx.investorAccountRequest.create({
        data: {
          referenceCode,
          userId: session.user.id,
          partnerId: partner.id,
          kycVerificationId: kyc.kycVerificationId!,
          requestType: input.requestType,
          idempotencyKey,
          consentAccepted: true,
          consentVersion: INVESTOR_ACCOUNT_CONSENT_VERSION,
          consentedAt: now,
          status: 'PENDING',
          rawPartnerStatus: shouldSimulateTimeout ? 'TIMEOUT_UNCONFIRMED' : 'PENDING',
          externalRequestRef,
          returnedExternalInvestorRef: pendingSidToken,
          ownershipValidationStatus: 'PENDING',
          isSimulated: true,
          safeErrorCode: shouldSimulateTimeout ? 'PARTNER_TIMEOUT' : null,
          statusReasonSafe: shouldSimulateTimeout ? C.timeoutBanner : null,
          submittedAt: now,
          sourceUpdatedAt: now,
          lastReceivedAt: now,
        },
        select: {
          id: true,
          referenceCode: true,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action: shouldSimulateTimeout
            ? INVESTOR_ACCOUNT_AUDIT_ACTIONS.partnerUnavailable
            : INVESTOR_ACCOUNT_AUDIT_ACTIONS.requested,
          entityType: 'investor_account_request',
          entityId: req.id,
          eventCategory: shouldSimulateTimeout ? 'INTEGRATION' : 'CONSENT',
          outcome: shouldSimulateTimeout ? 'FAILED' : 'SUCCESS',
          severity: shouldSimulateTimeout ? 'WARNING' : 'INFO',
          metadata: {
            referenceCode: req.referenceCode,
            partnerCode: partner.code,
            requestType: input.requestType,
            consentVersion: INVESTOR_ACCOUNT_CONSENT_VERSION,
            maskedSid: maskedSidForAudit,
            isSimulated: true,
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );

      return req;
    });

    await notifyInvestorAccountEvent({
      recipientUserId: session.user.id,
      recipientRole: session.user.accountType,
      requestId: created.id,
      referenceCode: created.referenceCode,
      outcome: autoActivatePrototype ? 'active' : 'requested',
      partnerName: partner.name,
      maskedAccountLabel: activatedMaskedLabel,
      idempotencyKey: `investor-account:${autoActivatePrototype ? 'active' : 'req'}:${created.id}:${session.user.id}`,
    }).catch(() => {});

    const workspace = await buildInvestorAccountWorkspaceData(session, partner.id);

    return {
      ok: true,
      workspace,
      requestId: created.id,
      referenceCode: created.referenceCode,
      idempotentHit: false,
      hadTechnicalError: shouldSimulateTimeout,
      message: shouldSimulateTimeout
        ? C.timeoutBanner
        : autoActivatePrototype && activatedMaskedLabel
          ? C.activeSummary(partner.name, activatedMaskedLabel)
          : `Pengajuan akun investor (${created.referenceCode}) telah dikirim ke ${partner.name} dengan status Menunggu.`,
    };
  } catch (error) {
    if (isUniqueConstraintError(error) && idempotencyKey) {
      const existing = await prisma.investorAccountRequest.findUnique({
        where: { idempotencyKey },
        select: { id: true, userId: true, referenceCode: true, partnerId: true },
      });
      if (existing && existing.userId === session.user.id) {
        const workspace = await buildInvestorAccountWorkspaceData(session, existing.partnerId);
        return {
          ok: true,
          workspace,
          requestId: existing.id,
          referenceCode: existing.referenceCode,
          idempotentHit: true,
          hadTechnicalError: false,
          message: C.duplicatePendingNote,
        };
      }
    }

    console.error(
      `[investment/investor-account] submit_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: 'Pengajuan akun investor belum dapat disimpan saat ini. Silakan coba lagi.',
    };
  }
}

/**
 * Memproses simulasi callback / pembaruan status dari mitra akun investor (mode sandbox PB-28).
 * - ACTIVE: validasi kepemilikan + buat/update PartnerAccountLink menjadi ACTIVE.
 * - PENDING / NEEDS_ACTION / REJECTED / OWNERSHIP_MISMATCH / TIMEOUT_ERROR / INVALID_RESPONSE.
 */
export async function processInvestorAccountPartnerCallbackBySession(
  session: AuthenticatedSession,
  input: InvestorAccountCallbackInput,
  meta: InvestorAccountRequestMeta = {}
): Promise<SimulateInvestorAccountCallbackActionResult> {
  if (!isInvestorEligibleRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: C.roleNotAllowedMessage,
    };
  }

  if (!isInvestorAccountSandboxSimulatorEnabled()) {
    return {
      ok: false,
      code: 'SIMULATOR_DISABLED',
      message: 'Simulator respons mitra akun investor hanya tersedia pada mode development/sandbox.',
    };
  }

  const targetRequest = input.requestId
    ? await prisma.investorAccountRequest.findUnique({
        where: { id: input.requestId },
        include: {
          partner: { select: { id: true, code: true, name: true } },
        },
      })
    : await prisma.investorAccountRequest.findFirst({
        where: { userId: session.user.id },
        orderBy: { createdAt: 'desc' },
        include: {
          partner: { select: { id: true, code: true, name: true } },
        },
      });

  if (!targetRequest) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      message: 'Belum ada pengajuan akun investor yang dapat diperbarui.',
    };
  }

  if (targetRequest.userId !== session.user.id) {
    await recordAuditEvent({
      actorUserId: session.user.id,
      subjectUserId: targetRequest.userId,
      actorRole: session.user.accountType,
      action: INVESTOR_ACCOUNT_AUDIT_ACTIONS.accessDenied,
      entityType: 'investor_account_request',
      entityId: targetRequest.id,
      eventCategory: 'SECURITY',
      outcome: 'DENIED',
      severity: 'WARNING',
      denialReason: 'NOT_RESOURCE_OWNER',
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
    }).catch(() => {});

    return {
      ok: false,
      code: 'FORBIDDEN',
      message: C.forbiddenMessage,
    };
  }

  const now = new Date();
  const previousStatus = normalizeInvestorStatus(targetRequest.status);

  // 1. Respons mitra tidak valid: status tidak diubah
  if (input.targetStatus === 'INVALID_RESPONSE') {
    await prisma.$transaction(async (tx) => {
      await tx.investorAccountRequest.update({
        where: { id: targetRequest.id },
        data: {
          safeErrorCode: 'INVALID_PARTNER_RESPONSE',
          lastReceivedAt: now,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action: INVESTOR_ACCOUNT_AUDIT_ACTIONS.invalidResponse,
          entityType: 'investor_account_request',
          entityId: targetRequest.id,
          eventCategory: 'SECURITY',
          outcome: 'DENIED',
          severity: 'WARNING',
          denialReason: 'INVALID_PARTNER_RESPONSE',
          metadata: {
            referenceCode: targetRequest.referenceCode,
            keptStatus: previousStatus,
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );
    });

    const workspace = await buildInvestorAccountWorkspaceData(session, targetRequest.partnerId);
    return {
      ok: true,
      workspace,
      appliedStatus: previousStatus,
      hadTechnicalError: false,
      hadInvalidResponse: true,
      message: C.invalidResponseBanner,
    };
  }

  // 2. Timeout / layanan mitra tidak tersedia: tetap PENDING (tidak pernah jadi ACTIVE)
  if (input.targetStatus === 'TIMEOUT_ERROR') {
    const keptStatus: InvestorAccountStatus = previousStatus === 'ACTIVE' ? 'ACTIVE' : 'PENDING';
    await prisma.$transaction(async (tx) => {
      if (previousStatus !== 'ACTIVE') {
        await tx.investorAccountRequest.update({
          where: { id: targetRequest.id },
          data: {
            status: 'PENDING',
            rawPartnerStatus: 'TIMEOUT_UNCONFIRMED',
            safeErrorCode: 'PARTNER_TIMEOUT',
            statusReasonSafe: C.timeoutBanner,
            lastReceivedAt: now,
          },
        });
      }

      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action: INVESTOR_ACCOUNT_AUDIT_ACTIONS.partnerUnavailable,
          entityType: 'investor_account_request',
          entityId: targetRequest.id,
          eventCategory: 'INTEGRATION',
          outcome: 'FAILED',
          severity: 'WARNING',
          metadata: {
            referenceCode: targetRequest.referenceCode,
            keptStatus,
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );
    });

    const workspace = await buildInvestorAccountWorkspaceData(session, targetRequest.partnerId);
    return {
      ok: true,
      workspace,
      appliedStatus: keptStatus,
      hadTechnicalError: true,
      hadInvalidResponse: false,
      message: C.timeoutBanner,
    };
  }

  // 3. Pengaitan ditolak karena kepemilikan/data tidak cocok (UF28 F)
  if (input.targetStatus === 'OWNERSHIP_MISMATCH') {
    await prisma.$transaction(async (tx) => {
      await tx.investorAccountRequest.update({
        where: { id: targetRequest.id },
        data: {
          status: 'REJECTED',
          rawPartnerStatus: 'OWNERSHIP_MISMATCH',
          ownershipValidationStatus: 'MISMATCH',
          safeErrorCode: 'OWNERSHIP_MISMATCH',
          statusReasonSafe: C.ownershipConflictBanner,
          sourceUpdatedAt: now,
          lastReceivedAt: now,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action: INVESTOR_ACCOUNT_AUDIT_ACTIONS.ownershipConflict,
          entityType: 'investor_account_request',
          entityId: targetRequest.id,
          eventCategory: 'SECURITY',
          outcome: 'DENIED',
          severity: 'WARNING',
          denialReason: 'PARTNER_OWNERSHIP_MISMATCH',
          metadata: {
            referenceCode: targetRequest.referenceCode,
            partnerCode: targetRequest.partner.code,
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );
    });

    const workspace = await buildInvestorAccountWorkspaceData(session, targetRequest.partnerId);
    return {
      ok: true,
      workspace,
      appliedStatus: 'REJECTED',
      hadTechnicalError: false,
      hadInvalidResponse: false,
      message: C.ownershipConflictBanner,
    };
  }

  // 4. Aktivasi akun investor oleh mitra (AC-2 & AC-4)
  if (input.targetStatus === 'ACTIVE') {
    // UF28 H: Callback aktivasi duplikat bersifat idempoten tanpa menimpa referensi akun yang sudah aktif
    if (previousStatus === 'ACTIVE' && targetRequest.partnerAccountLinkId) {
      const existingActiveLink = await prisma.partnerAccountLink.findUnique({
        where: { id: targetRequest.partnerAccountLinkId },
        select: { maskedAccountLabel: true, externalInvestorIdRef: true },
      });
      if (existingActiveLink) {
        const maskedExisting =
          existingActiveLink.maskedAccountLabel ||
          maskInvestorAccountRef(existingActiveLink.externalInvestorIdRef, 'INV');
        const workspace = await buildInvestorAccountWorkspaceData(session, targetRequest.partnerId);
        return {
          ok: true,
          workspace,
          appliedStatus: 'ACTIVE',
          hadTechnicalError: false,
          hadInvalidResponse: false,
          message: C.activeSummary(targetRequest.partner.name, maskedExisting),
        };
      }
    }

    const decodedSid = decodePendingSidToken(targetRequest.returnedExternalInvestorRef);
    const externalInvestorIdRef =
      input.externalInvestorRef?.trim() ||
      (decodedSid
        ? `SIM-LINK-${decodedSid.sidHash.slice(0, 8).toUpperCase()}-${decodedSid.tail}`
        : generateSimulatedInvestorIdRef());
    const sidHash = decodedSid
      ? decodedSid.sidHash
      : hashInvestorSidNumber(externalInvestorIdRef);
    const maskedLabel = decodedSid
      ? `SID ••••${decodedSid.tail}`
      : maskInvestorAccountRef(externalInvestorIdRef, 'INV');
    const ifuaRef = generateSimulatedIfuaRef();

    // Validasi akhir keunikan kepemilikan SID/referensi lintas pengguna sebelum pengaitan
    const conflict = await prisma.partnerAccountLink.findFirst({
      where: {
        partnerId: targetRequest.partnerId,
        userId: { not: session.user.id },
        OR: [{ sidNumberHash: sidHash }, { externalInvestorIdRef }],
      },
      select: { id: true },
    });

    if (conflict) {
      return {
        ok: false,
        code: 'OWNERSHIP_CONFLICT',
        message: C.ownershipConflictBanner,
      };
    }

    try {
      await prisma.$transaction(async (tx) => {
        const link = await tx.partnerAccountLink.upsert({
          where: {
            userId_partnerId: {
              userId: session.user.id,
              partnerId: targetRequest.partnerId,
            },
          },
          update: {
            kycVerificationId: targetRequest.kycVerificationId,
            externalInvestorIdRef,
            maskedAccountLabel: maskedLabel,
            linkMode: targetRequest.requestType,
            sidNumberHash: sidHash,
            ifuaRef,
            linkStatus: 'ACTIVE',
            rawPartnerStatus: 'ACTIVE_VERIFIED',
            statusReasonSafe: null,
            isSimulated: true,
            consentVersion: targetRequest.consentVersion,
            consentedAt: targetRequest.consentedAt,
            accessScopeGranted: true,
            verifiedAt: now,
            revokedAt: null,
          },
          create: {
            userId: session.user.id,
            partnerId: targetRequest.partnerId,
            kycVerificationId: targetRequest.kycVerificationId,
            externalInvestorIdRef,
            maskedAccountLabel: maskedLabel,
            linkMode: targetRequest.requestType,
            sidNumberHash: sidHash,
            ifuaRef,
            linkStatus: 'ACTIVE',
            rawPartnerStatus: 'ACTIVE_VERIFIED',
            statusReasonSafe: null,
            isSimulated: true,
            consentVersion: targetRequest.consentVersion,
            consentedAt: targetRequest.consentedAt,
            accessScopeGranted: true,
            verifiedAt: now,
          },
          select: { id: true },
        });

        await tx.investorAccountRequest.update({
          where: { id: targetRequest.id },
          data: {
            partnerAccountLinkId: link.id,
            status: 'ACTIVE',
            rawPartnerStatus: 'ACTIVE_VERIFIED',
            returnedExternalInvestorRef: externalInvestorIdRef,
            ownershipValidationStatus: 'MATCHED',
            safeErrorCode: null,
            statusReasonSafe: null,
            completedAt: now,
            sourceUpdatedAt: now,
            lastReceivedAt: now,
          },
        });

        await recordAuditEvent(
          {
            actorUserId: session.user.id,
            subjectUserId: session.user.id,
            actorRole: session.user.accountType,
            action: INVESTOR_ACCOUNT_AUDIT_ACTIONS.activated,
            entityType: 'partner_account_link',
            entityId: link.id,
            eventCategory: 'INTEGRATION',
            outcome: 'SUCCESS',
            severity: 'INFO',
            metadata: {
              requestId: targetRequest.id,
              referenceCode: targetRequest.referenceCode,
              partnerCode: targetRequest.partner.code,
              maskedAccountLabel: maskedLabel,
              linkMode: targetRequest.requestType,
              isSimulated: true,
            },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null,
          },
          tx
        );
      });

      await notifyInvestorAccountEvent({
        recipientUserId: session.user.id,
        recipientRole: session.user.accountType,
        requestId: targetRequest.id,
        referenceCode: targetRequest.referenceCode,
        outcome: 'active',
        partnerName: targetRequest.partner.name,
        maskedAccountLabel: maskedLabel,
        idempotencyKey: `investor-account:active:${targetRequest.id}:${session.user.id}`,
      }).catch(() => {});

      const workspace = await buildInvestorAccountWorkspaceData(session, targetRequest.partnerId);
      return {
        ok: true,
        workspace,
        appliedStatus: 'ACTIVE',
        hadTechnicalError: false,
        hadInvalidResponse: false,
        message: C.activeSummary(targetRequest.partner.name, maskedLabel),
      };
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return {
          ok: false,
          code: 'OWNERSHIP_CONFLICT',
          message: C.ownershipConflictBanner,
        };
      }
      console.error(
        `[investment/investor-account] activate_failed (${error instanceof Error ? error.name : 'unknown'})`
      );
      return {
        ok: false,
        code: 'SAVE_FAILED',
        message: 'Status aktivasi akun investor belum dapat disimpan. Silakan coba lagi.',
      };
    }
  }

  // 5. Status PENDING, NEEDS_ACTION, atau REJECTED
  const targetStatus: InvestorAccountStatus = input.targetStatus;
  const allowResubmit = input.allowResubmit ?? true;
  const safeReason =
    input.reasonSafe?.trim() ||
    (targetStatus === 'NEEDS_ACTION'
      ? 'Lengkapi konfirmasi data profil risiko dan tanda tangan elektronik pada mitra.'
      : targetStatus === 'REJECTED'
        ? 'Pengajuan tidak memenuhi ketentuan pembukaan akun pada mitra saat ini.'
        : null);

  await prisma.$transaction(async (tx) => {
    await tx.investorAccountRequest.update({
      where: { id: targetRequest.id },
      data: {
        status: targetStatus,
        rawPartnerStatus: targetStatus,
        safeErrorCode:
          targetStatus === 'REJECTED' && !allowResubmit
            ? 'RESUBMIT_FORBIDDEN'
            : targetStatus === 'PENDING'
              ? null
              : `PARTNER_${targetStatus}`,
        statusReasonSafe: safeReason,
        sourceUpdatedAt: now,
        lastReceivedAt: now,
      },
    });

    await recordAuditEvent(
      {
        actorUserId: session.user.id,
        subjectUserId: session.user.id,
        actorRole: session.user.accountType,
        action: INVESTOR_ACCOUNT_AUDIT_ACTIONS.statusUpdated,
        entityType: 'investor_account_request',
        entityId: targetRequest.id,
        eventCategory: 'INTEGRATION',
        outcome: 'SUCCESS',
        severity: targetStatus === 'REJECTED' ? 'WARNING' : 'INFO',
        metadata: {
          referenceCode: targetRequest.referenceCode,
          previousStatus,
          newStatus: targetStatus,
          allowResubmit,
        },
        ipAddress: meta.ipAddress ?? null,
        userAgent: meta.userAgent ?? null,
      },
      tx
    );
  });

  if (targetStatus === 'NEEDS_ACTION' || targetStatus === 'REJECTED') {
    await notifyInvestorAccountEvent({
      recipientUserId: session.user.id,
      recipientRole: session.user.accountType,
      requestId: targetRequest.id,
      referenceCode: targetRequest.referenceCode,
      outcome: targetStatus === 'NEEDS_ACTION' ? 'needs_action' : 'rejected',
      partnerName: targetRequest.partner.name,
      safeReason,
      idempotencyKey: `investor-account:${targetStatus}:${targetRequest.id}:${now.getTime()}`,
    }).catch(() => {});
  }

  const workspace = await buildInvestorAccountWorkspaceData(session, targetRequest.partnerId);
  return {
    ok: true,
    workspace,
    appliedStatus: targetStatus,
    hadTechnicalError: false,
    hadInvalidResponse: false,
    message:
      targetStatus === 'PENDING'
        ? C.pendingSummary(targetRequest.partner.name)
        : targetStatus === 'NEEDS_ACTION'
          ? C.needsActionSummary(safeReason)
          : C.rejectedSummary,
  };
}

/** Muat ulang status akun investor terbaru (wf28 & mo28). */
export async function reloadInvestorAccountStatusBySession(
  session: AuthenticatedSession,
  preferredPartnerId?: string | null
): Promise<ReloadInvestorAccountActionResult> {
  if (!isInvestorEligibleRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: C.roleNotAllowedMessage,
    };
  }

  try {
    const workspace = await buildInvestorAccountWorkspaceData(session, preferredPartnerId);
    return {
      ok: true,
      workspace,
      message: 'Status akun investor telah diperbarui.',
    };
  } catch (error) {
    console.error(
      `[investment/investor-account] reload_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: 'Status akun investor belum dapat diperbarui. Silakan coba lagi.',
    };
  }
}
