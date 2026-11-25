import 'server-only';
import { Prisma } from '@prisma/client';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { ACCOUNT_TYPES, type AccountType } from '@/modules/auth/types/register';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { formatRupiah } from '@/shared/lib/format';
import { prisma } from '@/shared/lib/prisma';
import {
  formatConsentExistingMessage,
  formatConsentRecordedMessage,
  formatContributionDisplay,
  formatTermsUpdatedBanner,
  PROGRAM_CONSENT_AUDIT_ACTIONS,
  PROGRAM_CONSENT_COPY as C,
  PROGRAM_CONSENT_FREQUENCY_SHORT_LABELS,
} from '../constants/program-consent';
import { formatWibDateTime } from '../constants/rdpu-catalog';
import {
  revokeProgramConsentSchema,
  submitProgramConsentSchema,
  toProgramConsentFieldErrors,
  updateProgramConsentSchema,
} from '../schemas/program-consent-schema';
import type {
  ContributionFrequency,
  ContributionType,
  EmployeeProgramEligibility,
  LoadProgramConsentWorkspaceResult,
  ProgramConsentAuditItem,
  ProgramConsentChoiceSnapshot,
  ProgramConsentRecord,
  ProgramConsentStatus,
  ProgramConsentWorkspaceData,
  ProgramTermSummary,
  RevokeProgramConsentResult,
  SubmitProgramConsentResult,
  UpdateProgramConsentResult,
} from '../types/program-consent';
import type {
  RdpuProductSummary,
  RdpuRiskLevel,
  RdpuSourceSyncStatus,
} from '../types/rdpu-catalog';
import { ensureProgramTermSeeded } from './program-term-seed';
import { ensureRdpuCatalogSeeded } from './rdpu-seed';

const EMPLOYEE_LINKING_PATH = '/daftar/karyawan';
const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

export interface RequestAuditMetadata {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface LoadWorkspaceOptions {
  preselectedProductSlug?: string | null;
  skipAutoSeed?: boolean;
}

function isAccountType(value: string): value is AccountType {
  return (ACCOUNT_TYPES as readonly string[]).includes(value);
}

function isUnavailableError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientInitializationError) return true;
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return UNAVAILABLE_CODES.has(error.code);
  }
  return false;
}

function normalizeContributionType(value: string): ContributionType {
  return value === 'percentage' ? 'percentage' : 'fixed_amount';
}

function normalizeFrequency(value: string): ContributionFrequency {
  return value === 'biweekly' ? 'biweekly' : 'monthly';
}

function normalizeConsentStatus(value: string): ProgramConsentStatus {
  if (value === 'superseded' || value === 'revoked' || value === 'expired') {
    return value;
  }
  return 'active';
}

function normalizeRiskLevel(value: string | null | undefined): RdpuRiskLevel | null {
  if (value === 'low' || value === 'moderate' || value === 'high') {
    return value;
  }
  return null;
}

function normalizeSyncStatus(value: string | null | undefined): RdpuSourceSyncStatus {
  if (value === 'stale' || value === 'sync_failed' || value === 'up_to_date') {
    return value;
  }
  return 'up_to_date';
}

type EligibilityResolution =
  | {
      ok: true;
      user: AuthSessionUser;
      eligibility: EmployeeProgramEligibility;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'INACTIVE_ACCOUNT' | 'NOT_ELIGIBLE';
      message: string;
      reasonDetail?: string;
      actionHref: string;
      actionLabel: string;
    };

/**
 * Memeriksa status sesi, keaktifan akun, peran khusus karyawan, keanggotaan perusahaan,
 * serta kelayakan program perusahaan di sisi server (AC-1, AF-01, AF-02).
 * Admin perusahaan dilarang keras memberikan persetujuan atas nama karyawan.
 */
async function resolveEmployeeProgramEligibility(
  sessionUser: AuthSessionUser
): Promise<EligibilityResolution> {
  const userRecord = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      id: true,
      fullName: true,
      email: true,
      accountType: true,
      accountStatus: true,
      emailVerified: true,
      employeeProfile: {
        select: {
          id: true,
          companyId: true,
          employeeNumber: true,
          department: true,
          jobPosition: true,
          membershipStatus: true,
          verifiedAt: true,
          company: {
            select: {
              id: true,
              name: true,
              companyCode: true,
              registrationStatus: true,
              programStatus: true,
              isProgramActive: true,
            },
          },
        },
      },
      employeeDetail: {
        select: {
          companyId: true,
          membershipStatus: true,
        },
      },
    },
  });

  if (!userRecord || !isAccountType(userRecord.accountType)) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionMessage,
      actionHref: '/login',
      actionLabel: C.af01SessionButton,
    };
  }

  if (userRecord.accountStatus !== 'active' || !userRecord.emailVerified) {
    return {
      ok: false,
      code: 'INACTIVE_ACCOUNT',
      message: C.af01InactiveMessage,
      actionHref: PROFILE_PATH,
      actionLabel: C.af01InactiveButton,
    };
  }

  if (userRecord.accountType === 'company_admin') {
    return {
      ok: false,
      code: 'NOT_ELIGIBLE',
      message: C.af02Message,
      reasonDetail: C.af02RoleAdminDetail,
      actionHref: PROFILE_PATH,
      actionLabel: C.af02ButtonProfile,
    };
  }

  if (userRecord.accountType !== 'employee') {
    return {
      ok: false,
      code: 'NOT_ELIGIBLE',
      message: C.af02Message,
      reasonDetail: C.af02RoleIndividualDetail,
      actionHref: PROFILE_PATH,
      actionLabel: C.af02ButtonProfile,
    };
  }

  const profile = userRecord.employeeProfile;
  if (!profile || profile.membershipStatus !== 'active' || !profile.company) {
    return {
      ok: false,
      code: 'NOT_ELIGIBLE',
      message: C.af02Message,
      reasonDetail: C.af02UnlinkedDetail,
      actionHref: EMPLOYEE_LINKING_PATH,
      actionLabel: C.af02ButtonLinking,
    };
  }

  const company = profile.company;
  const isCompanyProgramEligible =
    company.registrationStatus !== 'rejected' &&
    company.programStatus !== 'suspended' &&
    (company.programStatus === 'active' || company.isProgramActive);

  if (!isCompanyProgramEligible) {
    return {
      ok: false,
      code: 'NOT_ELIGIBLE',
      message: C.af02Message,
      reasonDetail: C.af02ProgramInactiveDetail,
      actionHref: PROFILE_PATH,
      actionLabel: C.af02ButtonProfile,
    };
  }

  return {
    ok: true,
    user: {
      id: userRecord.id,
      email: userRecord.email,
      fullName: userRecord.fullName,
      accountType: 'employee',
      accountStatus: 'active',
    },
    eligibility: {
      userId: userRecord.id,
      employeeProfileId: profile.id,
      companyId: company.id,
      companyName: company.name,
      companyCode: company.companyCode,
      employeeNumber: profile.employeeNumber,
      department: profile.department,
      jobPosition: profile.jobPosition,
      membershipStatus: 'active',
      programStatus: 'active',
      verifiedAt: profile.verifiedAt ? profile.verifiedAt.toISOString() : null,
    },
  };
}

function mapProductRecord(row: {
  id: string;
  productCode: string;
  slug: string;
  name: string;
  summary: string | null;
  riskLevel: string | null;
  riskDisclosure: string | null;
  investmentManager: string | null;
  custodianBank: string | null;
  historicalReturn1YrBps: number | null;
  historicalReturnPeriod: string | null;
  historicalReturnAsOf: Date | null;
  managementFeeText: string | null;
  managementFeeBps: number | null;
  otherFeeText: string | null;
  minimumInvestmentIdr: number | null;
  prospectusSummary: string | null;
  prospectusUrl: string | null;
  sourceSyncStatus: string;
  sourceUpdatedAt: Date | null;
  lastSyncAttemptAt: Date | null;
  lastSyncErrorCode: string | null;
  partner: {
    id: string;
    code: string;
    name: string;
    licenseAuthority: string | null;
    licenseNumber: string | null;
    verifiedAt: Date | null;
  };
}): RdpuProductSummary {
  return {
    id: row.id,
    productCode: row.productCode,
    slug: row.slug,
    name: row.name,
    category: 'rdpu',
    summary: row.summary,
    riskLevel: normalizeRiskLevel(row.riskLevel),
    riskDisclosure: row.riskDisclosure,
    investmentManager: row.investmentManager,
    custodianBank: row.custodianBank,
    historicalReturn1YrBps: row.historicalReturn1YrBps,
    historicalReturnPeriod: row.historicalReturnPeriod,
    historicalReturnAsOf: row.historicalReturnAsOf ? row.historicalReturnAsOf.toISOString() : null,
    managementFeeText: row.managementFeeText,
    managementFeeBps: row.managementFeeBps,
    otherFeeText: row.otherFeeText,
    minimumInvestmentIdr: row.minimumInvestmentIdr,
    prospectusSummary: row.prospectusSummary,
    prospectusUrl: row.prospectusUrl,
    sourceSyncStatus: normalizeSyncStatus(row.sourceSyncStatus),
    sourceUpdatedAt: row.sourceUpdatedAt ? row.sourceUpdatedAt.toISOString() : null,
    lastSyncAttemptAt: row.lastSyncAttemptAt ? row.lastSyncAttemptAt.toISOString() : null,
    lastSyncErrorCode: row.lastSyncErrorCode,
    partner: {
      id: row.partner.id,
      code: row.partner.code,
      name: row.partner.name,
      licenseAuthority: row.partner.licenseAuthority,
      licenseNumber: row.partner.licenseNumber,
      verifiedAt: row.partner.verifiedAt ? row.partner.verifiedAt.toISOString() : null,
    },
  };
}

function mapTermRecord(
  row: {
    id: string;
    companyId: string | null;
    productId: string | null;
    version: string;
    title: string;
    summaryText: string;
    fullContent: string;
    riskDisclosureText: string;
    payrollProcessorName: string;
    investmentProcessorName: string;
    defaultContributionType: string;
    defaultAmountIdr: number | null;
    defaultPercentageBps: number | null;
    defaultFrequency: string;
    effectiveFrom: Date;
  },
  companyName: string
): ProgramTermSummary {
  return {
    id: row.id,
    companyId: row.companyId,
    productId: row.productId,
    version: row.version,
    title: row.title,
    summaryText: row.summaryText,
    fullContent: row.fullContent,
    riskDisclosureText: row.riskDisclosureText,
    payrollProcessorName: row.companyId
      ? row.payrollProcessorName
      : `${companyName} (payroll)`,
    investmentProcessorName: row.investmentProcessorName,
    defaultContributionType: normalizeContributionType(row.defaultContributionType),
    defaultAmountIdr: row.defaultAmountIdr,
    defaultPercentageBps: row.defaultPercentageBps,
    defaultFrequency: normalizeFrequency(row.defaultFrequency),
    effectiveFrom: row.effectiveFrom.toISOString(),
  };
}

function parseChoiceSnapshot(raw: string): ProgramConsentChoiceSnapshot | null {
  try {
    const parsed = JSON.parse(raw) as ProgramConsentChoiceSnapshot;
    if (parsed && typeof parsed === 'object' && typeof parsed.productId === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function mapConsentRecord(row: {
  id: string;
  userId: string;
  employeeProfileId: string;
  companyId: string;
  productId: string;
  programTermId: string;
  status: string;
  termsVersion: string;
  contributionType: string;
  contributionAmountIdr: number | null;
  contributionPercentageBps: number | null;
  frequency: string;
  productNameSnapshot: string;
  payrollProcessorSnapshot: string;
  investmentProcessorSnapshot: string;
  choiceSummaryJson: string;
  explicitAffirmation: boolean;
  consentedAt: Date;
  revokedAt: Date | null;
  revokeReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  product?: {
    productCode: string;
    slug: string;
  } | null;
}): ProgramConsentRecord {
  const snapshot = parseChoiceSnapshot(row.choiceSummaryJson);
  return {
    id: row.id,
    userId: row.userId,
    employeeProfileId: row.employeeProfileId,
    companyId: row.companyId,
    productId: row.productId,
    productCode: row.product?.productCode ?? snapshot?.productCode ?? null,
    productSlug: row.product?.slug ?? snapshot?.productSlug ?? null,
    productName: row.productNameSnapshot,
    programTermId: row.programTermId,
    termsVersion: row.termsVersion,
    status: normalizeConsentStatus(row.status),
    contributionType: normalizeContributionType(row.contributionType),
    contributionAmountIdr: row.contributionAmountIdr,
    contributionPercentageBps: row.contributionPercentageBps,
    frequency: normalizeFrequency(row.frequency),
    payrollProcessorName: row.payrollProcessorSnapshot,
    investmentProcessorName: row.investmentProcessorSnapshot,
    explicitAffirmation: row.explicitAffirmation,
    consentedAt: row.consentedAt.toISOString(),
    revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
    revokeReason: row.revokeReason,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    choiceSummary: snapshot,
  };
}

function summarizeAuditLog(action: string, metadataJson: string | null): string {
  let meta: Record<string, unknown> = {};
  if (metadataJson) {
    try {
      const parsed = JSON.parse(metadataJson);
      if (parsed && typeof parsed === 'object') {
        meta = parsed as Record<string, unknown>;
      }
    } catch {
      // Abaikan metadata non-JSON
    }
  }

  const productName = typeof meta.productName === 'string' ? meta.productName : 'Produk RDPU';
  const termsVersion = typeof meta.termsVersion === 'string' ? `v${meta.termsVersion}` : '';
  const contributionText =
    typeof meta.contributionDisplay === 'string' ? meta.contributionDisplay : '';

  if (action === PROGRAM_CONSENT_AUDIT_ACTIONS.recorded) {
    return `Persetujuan dicatat untuk ${productName}${contributionText ? ` (${contributionText})` : ''} ${termsVersion}`.trim();
  }
  if (action === PROGRAM_CONSENT_AUDIT_ACTIONS.updated) {
    return `Instruksi diperbarui ke ${productName}${contributionText ? ` (${contributionText})` : ''} ${termsVersion}`.trim();
  }
  if (action === PROGRAM_CONSENT_AUDIT_ACTIONS.revoked) {
    const reason = typeof meta.revokeReason === 'string' && meta.revokeReason ? ` — ${meta.revokeReason}` : '';
    return `Persetujuan dicabut & instruksi berkala dihentikan (${productName})${reason}`;
  }
  return 'Aktivitas persetujuan program tercatat.';
}

async function findLatestActiveProgramTerm(
  companyId: string,
  companyName: string
): Promise<ProgramTermSummary | null> {
  const now = new Date();
  const baseWhere: Prisma.InvestmentProgramTermWhereInput = {
    status: 'active',
    effectiveFrom: { lte: now },
    OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: now } }],
  };

  // Prioritaskan dokumen ketentuan khusus perusahaan; jika tidak ada, gunakan ketentuan standar global.
  const companyTerm = await prisma.investmentProgramTerm.findFirst({
    where: {
      ...baseWhere,
      companyId,
    },
    orderBy: [{ effectiveFrom: 'desc' }, { createdAt: 'desc' }],
  });

  if (companyTerm) {
    return mapTermRecord(companyTerm, companyName);
  }

  const globalTerm = await prisma.investmentProgramTerm.findFirst({
    where: {
      ...baseWhere,
      companyId: null,
    },
    orderBy: [{ effectiveFrom: 'desc' }, { createdAt: 'desc' }],
  });

  return globalTerm ? mapTermRecord(globalTerm, companyName) : null;
}

async function loadEligibleEmployeeRdpuProducts(): Promise<RdpuProductSummary[]> {
  const rows = await prisma.investmentProduct.findMany({
    where: {
      category: 'rdpu',
      isMvpEligible: true,
      status: 'active',
      availableForEmployee: true,
      partner: {
        verificationStatus: 'verified',
        isActive: true,
      },
    },
    include: {
      partner: {
        select: {
          id: true,
          code: true,
          name: true,
          licenseAuthority: true,
          licenseNumber: true,
          verifiedAt: true,
        },
      },
    },
    orderBy: [{ name: 'asc' }],
  });

  return rows.map(mapProductRecord);
}

async function buildWorkspaceData(
  user: AuthSessionUser,
  eligibility: EmployeeProgramEligibility,
  activeTerm: ProgramTermSummary,
  products: RdpuProductSummary[],
  preselectedProductSlug?: string | null
): Promise<ProgramConsentWorkspaceData> {
  const [consentRows, auditRows] = await Promise.all([
    prisma.investmentProgramConsent.findMany({
      where: {
        userId: user.id,
        companyId: eligibility.companyId,
      },
      include: {
        product: {
          select: {
            productCode: true,
            slug: true,
          },
        },
      },
      orderBy: [{ consentedAt: 'desc' }, { createdAt: 'desc' }],
      take: 25,
    }),
    prisma.auditLog.findMany({
      where: {
        actorUserId: user.id,
        entityType: 'investment_program_consent',
      },
      orderBy: [{ createdAt: 'desc' }],
      take: 25,
      select: {
        id: true,
        action: true,
        entityId: true,
        metadataJson: true,
        createdAt: true,
      },
    }),
  ]);

  const consentHistory = consentRows.map(mapConsentRecord);
  const activeConsent = consentHistory.find((item) => item.status === 'active') ?? null;

  const normalizedSlug = preselectedProductSlug?.trim().toLowerCase() || null;
  const matchedProduct = normalizedSlug
    ? products.find((p) => p.slug.toLowerCase() === normalizedSlug) ?? null
    : null;

  const preselectedProductId =
    matchedProduct?.id ??
    activeConsent?.productId ??
    (activeTerm.productId && products.some((p) => p.id === activeTerm.productId)
      ? activeTerm.productId
      : products[0]?.id ?? null);

  const auditTrail: ProgramConsentAuditItem[] = auditRows.map((item) => ({
    id: item.id,
    action: item.action,
    entityId: item.entityId,
    createdAt: item.createdAt.toISOString(),
    summary: summarizeAuditLog(item.action, item.metadataJson),
  }));

  return {
    user,
    eligibility,
    products,
    preselectedProductId,
    activeTerm,
    activeConsent,
    consentHistory,
    auditTrail,
    fetchedAt: new Date().toISOString(),
  };
}

/**
 * 1. Memeriksa status kepesertaan karyawan & memuat ruang kerja persetujuan PB-16.
 */
export async function getProgramConsentWorkspaceBySession(
  sessionUser: AuthSessionUser,
  options: LoadWorkspaceOptions = {}
): Promise<LoadProgramConsentWorkspaceResult> {
  try {
    const access = await resolveEmployeeProgramEligibility(sessionUser);
    if (!access.ok) {
      return access;
    }

    if (!options.skipAutoSeed) {
      await Promise.all([ensureRdpuCatalogSeeded(prisma), ensureProgramTermSeeded(prisma)]);
    }

    const [activeTerm, products] = await Promise.all([
      findLatestActiveProgramTerm(access.eligibility.companyId, access.eligibility.companyName),
      loadEligibleEmployeeRdpuProducts(),
    ]);

    if (!activeTerm || products.length === 0) {
      return {
        ok: false,
        code: 'NO_TERMS',
        message: C.ef01Message,
      };
    }

    const workspace = await buildWorkspaceData(
      access.user,
      access.eligibility,
      activeTerm,
      products,
      options.preselectedProductSlug
    );

    return {
      ok: true,
      data: workspace,
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: C.ef03Banner,
      };
    }
    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: C.ef03Banner,
    };
  }
}

/**
 * 2. Menyimpan persetujuan eksplisit program investasi berkala beserta catatan audit trail atomik.
 * Menegakkan:
 * - Validasi Zod (produk RDPU, nominal/persentase, seluruh checkbox persetujuan `true`).
 * - Validasi ulang sesi, status akun, keanggotaan karyawan, dan kelayakan program (EF-02).
 * - Proteksi idempotensi (EF-04) & anti-duplikasi consent aktif (AF-03).
 * - Deteksi perubahan versi dokumen ketentuan (AF-06).
 */
export async function submitProgramConsentBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  requestMeta: RequestAuditMetadata = {}
): Promise<SubmitProgramConsentResult> {
  const parsed = submitProgramConsentSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Periksa kembali kelengkapan formulir persetujuan Anda.',
      fieldErrors: toProgramConsentFieldErrors(parsed.error),
    };
  }

  const input = parsed.data;

  try {
    const access = await resolveEmployeeProgramEligibility(sessionUser);
    if (!access.ok) {
      if (access.code === 'UNAUTHENTICATED') {
        return { ok: false, code: 'UNAUTHENTICATED', message: access.message };
      }
      if (access.code === 'INACTIVE_ACCOUNT') {
        return { ok: false, code: 'INACTIVE_ACCOUNT', message: access.message };
      }
      return {
        ok: false,
        code: 'NOT_ELIGIBLE',
        message: C.ef02Banner,
      };
    }

    const [activeTerm, products] = await Promise.all([
      findLatestActiveProgramTerm(access.eligibility.companyId, access.eligibility.companyName),
      loadEligibleEmployeeRdpuProducts(),
    ]);

    if (!activeTerm) {
      return {
        ok: false,
        code: 'NO_TERMS',
        message: C.ef01Message,
      };
    }

    // EF-04: Cek kunci idempotensi agar konfirmasi berulang tidak membuat bukti ganda.
    if (input.idempotencyKey) {
      const existingByKey = await prisma.investmentProgramConsent.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        include: {
          product: { select: { productCode: true, slug: true } },
        },
      });

      if (existingByKey && existingByKey.userId === access.user.id) {
        const consent = mapConsentRecord(existingByKey);
        const workspace = await buildWorkspaceData(
          access.user,
          access.eligibility,
          activeTerm,
          products,
          consent.productSlug
        );
        return {
          ok: true,
          mode: 'idempotent_replay',
          consent,
          workspace,
          message: formatConsentRecordedMessage(consent.termsVersion),
        };
      }
    }

    // AF-03: Pastikan tidak membuat bukti persetujuan aktif duplikat.
    const existingActive = await prisma.investmentProgramConsent.findFirst({
      where: {
        userId: access.user.id,
        companyId: access.eligibility.companyId,
        status: 'active',
      },
      include: {
        product: { select: { productCode: true, slug: true } },
      },
      orderBy: [{ consentedAt: 'desc' }],
    });

    if (existingActive) {
      const consent = mapConsentRecord(existingActive);
      const workspace = await buildWorkspaceData(
        access.user,
        access.eligibility,
        activeTerm,
        products,
        consent.productSlug
      );
      return {
        ok: true,
        mode: 'already_active',
        consent,
        workspace,
        message: formatConsentExistingMessage(
          consent.termsVersion,
          formatWibDateTime(consent.consentedAt)
        ),
      };
    }

    // AF-06: Pastikan versi dokumen ketentuan belum berubah sebelum konfirmasi.
    if (activeTerm.id !== input.programTermId || activeTerm.version !== input.termsVersion) {
      return {
        ok: false,
        code: 'TERMS_VERSION_CHANGED',
        message: formatTermsUpdatedBanner(activeTerm.version),
        latestTerm: activeTerm,
      };
    }

    const selectedProduct = products.find((item) => item.id === input.productId);
    if (!selectedProduct) {
      return {
        ok: false,
        code: 'PRODUCT_UNAVAILABLE',
        message:
          'Produk RDPU yang dipilih tidak tersedia atau bukan produk terverifikasi untuk peserta program.',
        fieldErrors: {
          productId: 'Pilih produk RDPU aktif dari mitra terverifikasi.',
        },
      };
    }

    // Validasi minimum investasi produk RDPU terpilih bila metode nominal tetap.
    if (
      input.contributionType === 'fixed_amount' &&
      selectedProduct.minimumInvestmentIdr !== null &&
      (input.contributionAmountIdr ?? 0) < selectedProduct.minimumInvestmentIdr
    ) {
      const minText = formatRupiah(selectedProduct.minimumInvestmentIdr);
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: `Nominal kontribusi untuk ${selectedProduct.name} minimal ${minText}.`,
        fieldErrors: {
          contributionAmountIdr: `Nominal minimal untuk produk ini adalah ${minText}.`,
        },
      };
    }

    const normalizedAmountIdr =
      input.contributionType === 'fixed_amount' ? input.contributionAmountIdr ?? null : null;
    const normalizedPercentageBps =
      input.contributionType === 'percentage' ? input.contributionPercentageBps ?? null : null;

    const payrollProcessorSnapshot = `${access.eligibility.companyName} (payroll)`;
    const investmentProcessorSnapshot = selectedProduct.partner.name;
    const consentedAt = new Date();

    const choiceSnapshot: ProgramConsentChoiceSnapshot = {
      productId: selectedProduct.id,
      productCode: selectedProduct.productCode,
      productSlug: selectedProduct.slug,
      productName: selectedProduct.name,
      partnerName: selectedProduct.partner.name,
      contributionType: input.contributionType,
      contributionAmountIdr: normalizedAmountIdr,
      contributionPercentageBps: normalizedPercentageBps,
      frequency: input.frequency,
      termsVersion: activeTerm.version,
      payrollProcessorName: payrollProcessorSnapshot,
      investmentProcessorName: investmentProcessorSnapshot,
      explicitCheckboxes: {
        agreeTermsAndRisk: true,
        agreePayrollDeduction: true,
        agreePersonalDecision: true,
      },
      recordedMode: 'initial',
    };

    const contributionDisplay = formatContributionDisplay(
      input.contributionType,
      normalizedAmountIdr,
      normalizedPercentageBps
    );

    const created = await prisma.$transaction(async (tx) => {
      const consentRow = await tx.investmentProgramConsent.create({
        data: {
          userId: access.user.id,
          employeeProfileId: access.eligibility.employeeProfileId,
          companyId: access.eligibility.companyId,
          productId: selectedProduct.id,
          programTermId: activeTerm.id,
          status: 'active',
          termsVersion: activeTerm.version,
          idempotencyKey: input.idempotencyKey ?? null,
          contributionType: input.contributionType,
          contributionAmountIdr: normalizedAmountIdr,
          contributionPercentageBps: normalizedPercentageBps,
          frequency: input.frequency,
          productNameSnapshot: selectedProduct.name,
          payrollProcessorSnapshot,
          investmentProcessorSnapshot,
          choiceSummaryJson: JSON.stringify(choiceSnapshot),
          explicitAffirmation: true,
          consentedAt,
          ipAddress: requestMeta.ipAddress?.slice(0, 128) ?? null,
          userAgent: requestMeta.userAgent?.slice(0, 512) ?? null,
        },
        include: {
          product: {
            select: {
              productCode: true,
              slug: true,
            },
          },
        },
      });

      await recordAuditEvent(
        {
          actorUserId: access.user.id,
          companyId: access.eligibility.companyId,
          action: PROGRAM_CONSENT_AUDIT_ACTIONS.recorded,
          entityType: 'investment_program_consent',
          entityId: consentRow.id,
          metadata: {
            userId: access.user.id,
            employeeProfileId: access.eligibility.employeeProfileId,
            productId: selectedProduct.id,
            productCode: selectedProduct.productCode,
            productName: selectedProduct.name,
            contributionType: input.contributionType,
            contributionAmountIdr: normalizedAmountIdr,
            contributionPercentageBps: normalizedPercentageBps,
            contributionDisplay,
            frequency: input.frequency,
            frequencyLabel: PROGRAM_CONSENT_FREQUENCY_SHORT_LABELS[input.frequency],
            termsVersion: activeTerm.version,
            programTermId: activeTerm.id,
            consentedAt: consentedAt.toISOString(),
            explicitAffirmation: true,
          },
          ipAddress: requestMeta.ipAddress ?? null,
          userAgent: requestMeta.userAgent ?? null,
        },
        tx
      );

      return consentRow;
    });

    const mappedConsent = mapConsentRecord(created);
    const workspace = await buildWorkspaceData(
      access.user,
      access.eligibility,
      activeTerm,
      products,
      selectedProduct.slug
    );

    return {
      ok: true,
      mode: 'created',
      consent: mappedConsent,
      workspace,
      message: formatConsentRecordedMessage(mappedConsent.termsVersion),
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return {
        ok: false,
        code: 'SAVE_FAILED',
        message: C.ef04Status,
      };
    }

    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: C.ef03Banner,
    };
  }
}

/**
 * 3. Mengubah nominal/persentase, produk RDPU, atau frekuensi instruksi berkala aktif.
 * Menjaga immutability audit trail: persetujuan lama ditandai `superseded` dan catatan baru `active` dibuat atomik.
 */
export async function updateProgramConsentBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  requestMeta: RequestAuditMetadata = {}
): Promise<UpdateProgramConsentResult> {
  const parsed = updateProgramConsentSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Periksa kembali rincian perubahan instruksi Anda.',
      fieldErrors: toProgramConsentFieldErrors(parsed.error),
    };
  }

  const input = parsed.data;

  try {
    const access = await resolveEmployeeProgramEligibility(sessionUser);
    if (!access.ok) {
      if (access.code === 'UNAUTHENTICATED') {
        return { ok: false, code: 'UNAUTHENTICATED', message: access.message };
      }
      if (access.code === 'INACTIVE_ACCOUNT') {
        return { ok: false, code: 'INACTIVE_ACCOUNT', message: access.message };
      }
      return { ok: false, code: 'NOT_ELIGIBLE', message: C.ef02Banner };
    }

    const [activeTerm, products, currentActive] = await Promise.all([
      findLatestActiveProgramTerm(access.eligibility.companyId, access.eligibility.companyName),
      loadEligibleEmployeeRdpuProducts(),
      prisma.investmentProgramConsent.findFirst({
        where: {
          id: input.activeConsentId,
          userId: access.user.id,
          companyId: access.eligibility.companyId,
          status: 'active',
        },
        include: {
          product: { select: { productCode: true, slug: true } },
        },
      }),
    ]);

    if (!activeTerm) {
      return { ok: false, code: 'NO_TERMS', message: C.ef01Message };
    }

    // EF-04 idempotency check untuk perubahan
    if (input.idempotencyKey) {
      const existingByKey = await prisma.investmentProgramConsent.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        include: { product: { select: { productCode: true, slug: true } } },
      });
      if (existingByKey && existingByKey.userId === access.user.id) {
        const consent = mapConsentRecord(existingByKey);
        const workspace = await buildWorkspaceData(
          access.user,
          access.eligibility,
          activeTerm,
          products,
          consent.productSlug
        );
        return {
          ok: true,
          consent,
          workspace,
          message: C.updatedSuccessMessage,
        };
      }
    }

    if (!currentActive) {
      return {
        ok: false,
        code: 'NO_ACTIVE_CONSENT',
        message: 'Persetujuan aktif yang ingin diubah tidak ditemukan atau sudah tidak berlaku.',
      };
    }

    if (activeTerm.id !== input.programTermId || activeTerm.version !== input.termsVersion) {
      return {
        ok: false,
        code: 'TERMS_VERSION_CHANGED',
        message: formatTermsUpdatedBanner(activeTerm.version),
        latestTerm: activeTerm,
      };
    }

    const selectedProduct = products.find((item) => item.id === input.productId);
    if (!selectedProduct) {
      return {
        ok: false,
        code: 'PRODUCT_UNAVAILABLE',
        message:
          'Produk RDPU yang dipilih tidak tersedia atau bukan produk terverifikasi untuk peserta program.',
        fieldErrors: {
          productId: 'Pilih produk RDPU aktif dari mitra terverifikasi.',
        },
      };
    }

    if (
      input.contributionType === 'fixed_amount' &&
      selectedProduct.minimumInvestmentIdr !== null &&
      (input.contributionAmountIdr ?? 0) < selectedProduct.minimumInvestmentIdr
    ) {
      const minText = formatRupiah(selectedProduct.minimumInvestmentIdr);
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: `Nominal kontribusi untuk ${selectedProduct.name} minimal ${minText}.`,
        fieldErrors: {
          contributionAmountIdr: `Nominal minimal untuk produk ini adalah ${minText}.`,
        },
      };
    }

    const normalizedAmountIdr =
      input.contributionType === 'fixed_amount' ? input.contributionAmountIdr ?? null : null;
    const normalizedPercentageBps =
      input.contributionType === 'percentage' ? input.contributionPercentageBps ?? null : null;

    const payrollProcessorSnapshot = `${access.eligibility.companyName} (payroll)`;
    const investmentProcessorSnapshot = selectedProduct.partner.name;
    const consentedAt = new Date();

    const choiceSnapshot: ProgramConsentChoiceSnapshot = {
      productId: selectedProduct.id,
      productCode: selectedProduct.productCode,
      productSlug: selectedProduct.slug,
      productName: selectedProduct.name,
      partnerName: selectedProduct.partner.name,
      contributionType: input.contributionType,
      contributionAmountIdr: normalizedAmountIdr,
      contributionPercentageBps: normalizedPercentageBps,
      frequency: input.frequency,
      termsVersion: activeTerm.version,
      payrollProcessorName: payrollProcessorSnapshot,
      investmentProcessorName: investmentProcessorSnapshot,
      explicitCheckboxes: {
        agreeTermsAndRisk: true,
        agreePayrollDeduction: true,
        agreePersonalDecision: true,
      },
      recordedMode: 'update',
      previousConsentId: currentActive.id,
    };

    const contributionDisplay = formatContributionDisplay(
      input.contributionType,
      normalizedAmountIdr,
      normalizedPercentageBps
    );

    const updatedRecord = await prisma.$transaction(async (tx) => {
      await tx.investmentProgramConsent.update({
        where: { id: currentActive.id },
        data: { status: 'superseded' },
      });

      const nextConsent = await tx.investmentProgramConsent.create({
        data: {
          userId: access.user.id,
          employeeProfileId: access.eligibility.employeeProfileId,
          companyId: access.eligibility.companyId,
          productId: selectedProduct.id,
          programTermId: activeTerm.id,
          status: 'active',
          termsVersion: activeTerm.version,
          idempotencyKey: input.idempotencyKey ?? null,
          contributionType: input.contributionType,
          contributionAmountIdr: normalizedAmountIdr,
          contributionPercentageBps: normalizedPercentageBps,
          frequency: input.frequency,
          productNameSnapshot: selectedProduct.name,
          payrollProcessorSnapshot,
          investmentProcessorSnapshot,
          choiceSummaryJson: JSON.stringify(choiceSnapshot),
          explicitAffirmation: true,
          consentedAt,
          ipAddress: requestMeta.ipAddress?.slice(0, 128) ?? null,
          userAgent: requestMeta.userAgent?.slice(0, 512) ?? null,
        },
        include: {
          product: {
            select: {
              productCode: true,
              slug: true,
            },
          },
        },
      });

      await recordAuditEvent(
        {
          actorUserId: access.user.id,
          companyId: access.eligibility.companyId,
          action: PROGRAM_CONSENT_AUDIT_ACTIONS.updated,
          entityType: 'investment_program_consent',
          entityId: nextConsent.id,
          metadata: {
            userId: access.user.id,
            previousConsentId: currentActive.id,
            newConsentId: nextConsent.id,
            previousProductId: currentActive.productId,
            productId: selectedProduct.id,
            productCode: selectedProduct.productCode,
            productName: selectedProduct.name,
            contributionType: input.contributionType,
            contributionAmountIdr: normalizedAmountIdr,
            contributionPercentageBps: normalizedPercentageBps,
            contributionDisplay,
            frequency: input.frequency,
            termsVersion: activeTerm.version,
            consentedAt: consentedAt.toISOString(),
          },
          ipAddress: requestMeta.ipAddress ?? null,
          userAgent: requestMeta.userAgent ?? null,
        },
        tx
      );

      return nextConsent;
    });

    const mappedConsent = mapConsentRecord(updatedRecord);
    const workspace = await buildWorkspaceData(
      access.user,
      access.eligibility,
      activeTerm,
      products,
      selectedProduct.slug
    );

    return {
      ok: true,
      consent: mappedConsent,
      workspace,
      message: C.updatedSuccessMessage,
    };
  } catch {
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: C.ef03Banner,
    };
  }
}

/**
 * 4. Menghentikan / mencabut persetujuan instruksi investasi berkala secara eksplisit + audit trail.
 */
export async function revokeProgramConsentBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  requestMeta: RequestAuditMetadata = {}
): Promise<RevokeProgramConsentResult> {
  const parsed = revokeProgramConsentSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Konfirmasi pencabutan persetujuan belum lengkap.',
      fieldErrors: toProgramConsentFieldErrors(parsed.error),
    };
  }

  const input = parsed.data;

  try {
    const access = await resolveEmployeeProgramEligibility(sessionUser);
    if (!access.ok) {
      if (access.code === 'UNAUTHENTICATED') {
        return { ok: false, code: 'UNAUTHENTICATED', message: access.message };
      }
      if (access.code === 'INACTIVE_ACCOUNT') {
        return { ok: false, code: 'INACTIVE_ACCOUNT', message: access.message };
      }
      return { ok: false, code: 'NOT_ELIGIBLE', message: C.ef02Banner };
    }

    const existing = await prisma.investmentProgramConsent.findFirst({
      where: {
        id: input.consentId,
        userId: access.user.id,
        companyId: access.eligibility.companyId,
        status: 'active',
      },
      include: {
        product: { select: { productCode: true, slug: true } },
      },
    });

    if (!existing) {
      return {
        ok: false,
        code: 'NO_ACTIVE_CONSENT',
        message: 'Tidak ditemukan persetujuan aktif yang dapat dicabut.',
      };
    }

    const revokedAt = new Date();
    const updatedRow = await prisma.$transaction(async (tx) => {
      const row = await tx.investmentProgramConsent.update({
        where: { id: existing.id },
        data: {
          status: 'revoked',
          revokedAt,
          revokeReason: input.revokeReason,
        },
        include: {
          product: { select: { productCode: true, slug: true } },
        },
      });

      await recordAuditEvent(
        {
          actorUserId: access.user.id,
          companyId: access.eligibility.companyId,
          action: PROGRAM_CONSENT_AUDIT_ACTIONS.revoked,
          entityType: 'investment_program_consent',
          entityId: row.id,
          metadata: {
            userId: access.user.id,
            productId: row.productId,
            productName: row.productNameSnapshot,
            termsVersion: row.termsVersion,
            revokedAt: revokedAt.toISOString(),
            revokeReason: input.revokeReason,
          },
          ipAddress: requestMeta.ipAddress ?? null,
          userAgent: requestMeta.userAgent ?? null,
        },
        tx
      );

      return row;
    });

    const [activeTerm, products] = await Promise.all([
      findLatestActiveProgramTerm(access.eligibility.companyId, access.eligibility.companyName),
      loadEligibleEmployeeRdpuProducts(),
    ]);

    if (!activeTerm) {
      return {
        ok: false,
        code: 'SAVE_FAILED',
        message: C.ef01Message,
      };
    }

    const revokedConsent = mapConsentRecord(updatedRow);
    const workspace = await buildWorkspaceData(
      access.user,
      access.eligibility,
      activeTerm,
      products,
      revokedConsent.productSlug
    );

    return {
      ok: true,
      revokedConsent,
      workspace,
      message: C.revokedSuccessMessage,
    };
  } catch {
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: C.ef03Banner,
    };
  }
}
