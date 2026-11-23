import 'server-only';
import { Prisma } from '@prisma/client';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { prisma } from '@/shared/lib/prisma';
import {
  COMPANY_DASHBOARD_COPY as C,
  DEFAULT_MIN_DIVISION_PRIVACY_THRESHOLD,
  SUPPRESSED_DIVISION_LABEL,
  resolvePrivacyThreshold,
} from '../constants/company-dashboard';
import type {
  CompanyDashboardData,
  CompanyDivisionParticipationItem,
  CompanyDivisionSummary,
  CompanyOrganizationSummary,
  LoadCompanyDashboardResult,
  ReloadCompanyDivisionsResult,
} from '../types/company-dashboard';
import { queryCompanyAdminAuthorization } from './company-admin-auth';

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

function isUnavailableError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return true;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return UNAVAILABLE_CODES.has(error.code);
  }
  return false;
}

export interface DivisionRawCount {
  department: string | null;
  count: number;
}

/**
 * Mengagregasi jumlah peserta aktif per divisi dengan perlindungan privasi kelompok kecil (AC-3 / AF-03):
 * - Divisi dengan jumlah < threshold digabung ke "Lainnya*".
 * - Jika gabungan "Lainnya*" sendiri >= threshold, tampilkan sebagai kelompok gabungan berikon Lock.
 * - Jika gabungan "Lainnya*" masih < threshold (> 0), jumlahnya disembunyikan agar tidak dapat
 *   diidentifikasi lewat pengurangan dari total peserta aktif.
 * - Jika tidak ada satupun divisi yang mencapai threshold dan total < threshold, rincian per divisi
 *   disembunyikan seluruhnya (`suppressed_all`).
 */
export function aggregateCompanyDivisionsWithPrivacy(
  rawCounts: ReadonlyArray<DivisionRawCount>,
  threshold: number = DEFAULT_MIN_DIVISION_PRIVACY_THRESHOLD
): CompanyDivisionSummary {
  const safeThreshold = Math.max(2, Math.floor(threshold));
  const normalizedMap = new Map<string, number>();

  for (const row of rawCounts) {
    if (!Number.isFinite(row.count) || row.count <= 0) continue;
    const normalizedLabel = row.department?.trim() || '';
    const current = normalizedMap.get(normalizedLabel) ?? 0;
    normalizedMap.set(normalizedLabel, current + Math.floor(row.count));
  }

  let totalActive = 0;
  for (const count of Array.from(normalizedMap.values())) {
    totalActive += count;
  }

  if (totalActive === 0) {
    return {
      status: 'empty',
      items: [],
      hasPrivacySuppression: false,
      hasHiddenSmallGroup: false,
      privacyThreshold: safeThreshold,
    };
  }

  const visibleEntries: Array<{ label: string; count: number; isSuppressedGroup: boolean }> = [];
  let smallGroupTotal = 0;
  let suppressedSourceCount = 0;

  for (const [label, count] of Array.from(normalizedMap.entries())) {
    // Divisi tanpa nama atau di bawah ambang minimum masuk ke kelompok kecil untuk digabung.
    if (!label || count < safeThreshold) {
      smallGroupTotal += count;
      suppressedSourceCount += 1;
    } else {
      visibleEntries.push({
        label,
        count,
        isSuppressedGroup: false,
      });
    }
  }

  visibleEntries.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.label.localeCompare(b.label, 'id');
  });

  let hasHiddenSmallGroup = false;

  if (smallGroupTotal >= safeThreshold) {
    visibleEntries.push({
      label: SUPPRESSED_DIVISION_LABEL,
      count: smallGroupTotal,
      isSuppressedGroup: true,
    });
  } else if (smallGroupTotal > 0) {
    // Kelompok kecil tersisa di bawah ambang: disembunyikan agar tidak membocorkan identitas individu.
    hasHiddenSmallGroup = true;
  }

  const hasPrivacySuppression = suppressedSourceCount > 0;

  if (visibleEntries.length === 0) {
    return {
      status: 'suppressed_all',
      items: [],
      hasPrivacySuppression: true,
      hasHiddenSmallGroup: true,
      privacyThreshold: safeThreshold,
    };
  }

  const maxCount = Math.max(...visibleEntries.map((item) => item.count), 1);
  const items: CompanyDivisionParticipationItem[] = visibleEntries.map((item) => ({
    label: item.label,
    count: item.count,
    barPercentage: Math.max(8, Math.round((item.count / maxCount) * 100)),
    isSuppressedGroup: item.isSuppressedGroup,
  }));

  return {
    status: 'ready',
    items,
    hasPrivacySuppression,
    hasHiddenSmallGroup,
    privacyThreshold: safeThreshold,
  };
}

export type DivisionSourceFetcher = (
  companyId: string,
  privacyThreshold: number
) => Promise<CompanyDivisionSummary>;

/**
 * Mengambil rincian partisipasi agregat per divisi secara terisolasi (EF-01).
 * Hanya membaca kolom `department` untuk karyawan `active` di `companyId` terotorisasi
 * tanpa pernah mengembalikan identitas, saldo, atau portofolio karyawan.
 */
export async function fetchCompanyDivisionParticipation(
  companyId: string,
  privacyThreshold: number = resolvePrivacyThreshold(process.env.COMPANY_DASHBOARD_MIN_GROUP_SIZE)
): Promise<CompanyDivisionSummary> {
  const grouped = await prisma.employeeProfile.groupBy({
    by: ['department'],
    where: {
      companyId,
      membershipStatus: 'active',
    },
    _count: {
      _all: true,
    },
  });

  const rawCounts: DivisionRawCount[] = grouped.map((entry) => ({
    department: entry.department,
    count: entry._count._all,
  }));

  return aggregateCompanyDivisionsWithPrivacy(rawCounts, privacyThreshold);
}

export function createUnavailableDivisionSummary(
  privacyThreshold: number = resolvePrivacyThreshold(process.env.COMPANY_DASHBOARD_MIN_GROUP_SIZE),
  errorMessage: string = C.partialErrorMessage
): CompanyDivisionSummary {
  return {
    status: 'unavailable',
    items: [],
    hasPrivacySuppression: false,
    hasHiddenSmallGroup: false,
    privacyThreshold,
    errorMessage,
  };
}

async function queryCompanyAggregateMetrics(companyId: string): Promise<{
  activeParticipants: number;
  pendingVerificationParticipants: number;
  latestMembershipUpdate: Date | null;
}> {
  const [profiles, registrationDetails] = await Promise.all([
    prisma.employeeProfile.findMany({
      where: { companyId },
      select: {
        userId: true,
        membershipStatus: true,
        verifiedAt: true,
        updatedAt: true,
      },
    }),
    prisma.employeeRegistrationDetail.findMany({
      where: { companyId },
      select: {
        userId: true,
        membershipStatus: true,
        updatedAt: true,
      },
    }),
  ]);

  // Deduplikasi per userId di sisi server agar peserta yang tercatat di kedua tabel tidak dihitung ganda.
  const statusByUser = new Map<string, string>();
  let latestDate: Date | null = null;

  const trackDate = (candidate: Date | null | undefined) => {
    if (!candidate) return;
    if (!latestDate || candidate.getTime() > latestDate.getTime()) {
      latestDate = candidate;
    }
  };

  for (const detail of registrationDetails) {
    statusByUser.set(detail.userId, detail.membershipStatus);
    trackDate(detail.updatedAt);
  }

  for (const profile of profiles) {
    // EmployeeProfile menjadi sumber otoritatif ketika karyawan sudah terverifikasi/terhubung.
    statusByUser.set(profile.userId, profile.membershipStatus);
    trackDate(profile.updatedAt);
    trackDate(profile.verifiedAt);
  }

  let activeParticipants = 0;
  let pendingVerificationParticipants = 0;

  for (const status of Array.from(statusByUser.values())) {
    if (status === 'active') {
      activeParticipants += 1;
    } else if (status === 'pending_verification') {
      pendingVerificationParticipants += 1;
    }
  }

  return {
    activeParticipants,
    pendingVerificationParticipants,
    latestMembershipUpdate: latestDate,
  };
}

export interface LoadCompanyDashboardOptions {
  /** Parameter companyId dari URL/query (jika ada) untuk memvalidasi batas kewenangan organisasi (EF-03). */
  requestedCompanyId?: string | null;
  /** Menandai adanya percobaan meminta data saldo/portofolio individu karyawan (EF-02 / AC-4). */
  attemptedIndividualAccess?: boolean;
  /** Override ambang minimum privasi (untuk pengujian terisolasi). */
  privacyThreshold?: number;
  /** Dapat disuntikkan pada pengujian terisolasi untuk mensimulasikan kegagalan parsial (EF-01). */
  divisionFetcher?: DivisionSourceFetcher;
}

/**
 * Data fetcher utama Dashboard Perusahaan (PB-11).
 * - Identitas admin selalu dibaca dari sesi JWT terautentikasi (`sessionUser.id`).
 * - Memvalidasi peran `company_admin`, status akun aktif, dan verifikasi organisasi dari DB (AF-02).
 * - Tidak pernah mempercayai `companyId` dari browser tanpa pemeriksaan kewenangan organisasi (EF-03).
 * - Menolak akses informasi saldo/portofolio individu karyawan (EF-02 / AC-4).
 * - Menghitung seluruh metrik dan privasi kelompok kecil secara agregat di sisi server (AC-2 & AC-3).
 */
export async function getCompanyDashboardBySession(
  sessionUser: AuthSessionUser,
  options: LoadCompanyDashboardOptions = {}
): Promise<LoadCompanyDashboardResult> {
  if (sessionUser.accountType !== 'company_admin') {
    const fallback = DASHBOARD_ROUTES[sessionUser.accountType];
    return {
      ok: false,
      code: 'UNAUTHORIZED_ORG',
      message: C.af02Message,
      fallbackPath: fallback.path,
      fallbackLabel: fallback.label,
    };
  }

  const privacyThreshold =
    options.privacyThreshold ??
    resolvePrivacyThreshold(process.env.COMPANY_DASHBOARD_MIN_GROUP_SIZE);
  const divisionFetcher = options.divisionFetcher ?? fetchCompanyDivisionParticipation;

  try {
    const authContext = await queryCompanyAdminAuthorization(sessionUser.id);
    if (
      !authContext ||
      authContext.user.accountStatus !== 'active' ||
      !authContext.user.emailVerified
    ) {
      return {
        ok: false,
        code: 'UNAUTHENTICATED',
        message: C.af01Message,
      };
    }

    if (authContext.user.accountType !== 'company_admin') {
      const fallback = DASHBOARD_ROUTES[authContext.user.accountType];
      return {
        ok: false,
        code: 'UNAUTHORIZED_ORG',
        message: C.af02Message,
        fallbackPath: fallback.path,
        fallbackLabel: fallback.label,
      };
    }

    // AF-02: Admin belum memiliki organisasi yang terverifikasi dalam kewenangannya.
    if (authContext.verifiedCompanies.length === 0) {
      return {
        ok: false,
        code: 'UNAUTHORIZED_ORG',
        message: C.af02Message,
      };
    }

    const requestedCompanyId = options.requestedCompanyId?.trim() || null;
    let selectedScope = authContext.verifiedCompanies[0];

    if (requestedCompanyId) {
      const matched = authContext.verifiedCompanies.find(
        (item) => item.companyId === requestedCompanyId
      );
      if (!matched) {
        // EF-03: Percobaan akses lintas organisasi di luar cakupan kewenangan admin.
        return {
          ok: false,
          code: 'FORBIDDEN_CROSS_ORG',
          message: C.ef03Message,
        };
      }
      selectedScope = matched;
    }

    const aggregate = await queryCompanyAggregateMetrics(selectedScope.companyId);
    const isEmpty =
      aggregate.activeParticipants === 0 && aggregate.pendingVerificationParticipants === 0;

    let divisions: CompanyDivisionSummary;
    if (isEmpty) {
      divisions = {
        status: 'empty',
        items: [],
        hasPrivacySuppression: false,
        hasHiddenSmallGroup: false,
        privacyThreshold,
      };
    } else {
      try {
        divisions = await divisionFetcher(selectedScope.companyId, privacyThreshold);
      } catch {
        // EF-01: Sumber divisi gagal dimuat — tetap tampilkan status program & metrik agregat.
        divisions = createUnavailableDivisionSummary(privacyThreshold);
      }
    }

    const latestTimestamp = isEmpty
      ? null
      : (aggregate.latestMembershipUpdate ?? selectedScope.companyUpdatedAt).toISOString();

    const organization: CompanyOrganizationSummary = {
      companyId: selectedScope.companyId,
      companyName: selectedScope.companyName,
      companyCode: selectedScope.companyCode,
      registrationStatus: selectedScope.registrationStatus,
      programStatus: isEmpty && selectedScope.programStatus !== 'suspended'
        ? selectedScope.programStatus === 'active'
          ? 'active'
          : 'unavailable'
        : selectedScope.programStatus,
      lastUpdatedAt: latestTimestamp,
    };

    const data: CompanyDashboardData = {
      user: {
        id: authContext.user.id,
        fullName: authContext.user.fullName,
        email: authContext.user.email,
        accountType: 'company_admin',
        accountStatus: 'active',
      },
      organization,
      metrics: {
        isEmpty,
        activeParticipants: aggregate.activeParticipants,
        pendingVerificationParticipants: aggregate.pendingVerificationParticipants,
      },
      divisions,
      fetchedAt: new Date().toISOString(),
      blockedIndividualAccessMessage: options.attemptedIndividualAccess
        ? C.ef02Message
        : undefined,
    };

    return {
      ok: true,
      data,
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: C.loadFailedMessage,
      };
    }
    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: C.loadFailedMessage,
    };
  }
}

/**
 * Memuat ulang khusus bagian Partisipasi per Divisi secara terisolasi (EF-01 tombol "Muat Ulang").
 */
export async function reloadCompanyDivisionsBySession(
  sessionUser: AuthSessionUser,
  options: {
    requestedCompanyId?: string | null;
    privacyThreshold?: number;
    divisionFetcher?: DivisionSourceFetcher;
  } = {}
): Promise<ReloadCompanyDivisionsResult> {
  if (sessionUser.accountType !== 'company_admin') {
    return {
      ok: false,
      code: 'UNAUTHORIZED_ORG',
      message: C.af02Message,
    };
  }

  const privacyThreshold =
    options.privacyThreshold ??
    resolvePrivacyThreshold(process.env.COMPANY_DASHBOARD_MIN_GROUP_SIZE);
  const divisionFetcher = options.divisionFetcher ?? fetchCompanyDivisionParticipation;

  try {
    const authContext = await queryCompanyAdminAuthorization(sessionUser.id);
    if (
      !authContext ||
      authContext.user.accountStatus !== 'active' ||
      !authContext.user.emailVerified
    ) {
      return {
        ok: false,
        code: 'UNAUTHENTICATED',
        message: C.af01Message,
      };
    }

    if (
      authContext.user.accountType !== 'company_admin' ||
      authContext.verifiedCompanies.length === 0
    ) {
      return {
        ok: false,
        code: 'UNAUTHORIZED_ORG',
        message: C.af02Message,
      };
    }

    const requestedCompanyId = options.requestedCompanyId?.trim() || null;
    const selectedScope = requestedCompanyId
      ? authContext.verifiedCompanies.find((item) => item.companyId === requestedCompanyId)
      : authContext.verifiedCompanies[0];

    if (!selectedScope) {
      return {
        ok: false,
        code: 'UNAUTHORIZED_ORG',
        message: C.ef03Message,
      };
    }

    try {
      const divisions = await divisionFetcher(selectedScope.companyId, privacyThreshold);
      return {
        ok: true,
        divisions,
        fetchedAt: new Date().toISOString(),
      };
    } catch {
      return {
        ok: true,
        divisions: createUnavailableDivisionSummary(privacyThreshold),
        fetchedAt: new Date().toISOString(),
      };
    }
  } catch {
    return {
      ok: false,
      code: 'UNAVAILABLE',
      message: C.partialErrorMessage,
    };
  }
}
