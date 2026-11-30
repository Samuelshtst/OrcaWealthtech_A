import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  hasForbiddenOrcaPodDrilldownRequest,
  orcaPodQuerySchema,
  OrcaPodView,
} from '@/modules/dashboard';
import {
  getOrcaPodBySession,
  type OrcaPodAuditMeta,
} from '@/modules/dashboard/server/orca-pod-service';

export const metadata: Metadata = {
  title: 'Orca Pod — Dashboard Agregat Kesejahteraan Finansial | Orca Wealthtech',
  description:
    'Lihat ringkasan agregat partisipasi program, konsistensi kontribusi, dan distribusi pencapaian Orca Goals tanpa mengakses data pribadi karyawan.',
};

interface OrcaPodPageProps {
  searchParams?: Record<string, string | string[] | undefined>;
}

function readSingleParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function readRequestAuditMeta(): Promise<OrcaPodAuditMeta> {
  try {
    const headerStore = await headers();
    const forwardedFor = headerStore.get('x-forwarded-for');
    const ipAddress =
      forwardedFor?.split(',')[0]?.trim() ||
      headerStore.get('x-real-ip')?.trim() ||
      null;
    const userAgent = headerStore.get('user-agent')?.trim() || null;
    return { ipAddress, userAgent };
  } catch {
    return { ipAddress: null, userAgent: null };
  }
}

/**
 * Thin route PB-23: Orca Pod (/orca-pod).
 * Memvalidasi sesi JWT dan otorisasi khusus admin perusahaan (`company_admin`) di server,
 * menolak akses lintas organisasi (A2) dan percobaan drill-down individu (A7),
 * lalu mendelegasikan seluruh tampilan ke modules/dashboard.
 */
export default async function OrcaPodPage({ searchParams }: OrcaPodPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const auditMeta = await readRequestAuditMeta();
  const attemptedIndividualDrilldown = hasForbiddenOrcaPodDrilldownRequest(searchParams);

  const parsedQuery = orcaPodQuerySchema.safeParse({
    companyId: readSingleParam(searchParams?.companyId),
    orgId: readSingleParam(searchParams?.orgId),
    periodKey: readSingleParam(searchParams?.period) ?? readSingleParam(searchParams?.periodKey),
    cohort: readSingleParam(searchParams?.cohort),
    tenureBand:
      readSingleParam(searchParams?.tenure) ?? readSingleParam(searchParams?.tenureBand),
  });

  const result = await getOrcaPodBySession(session.user, {
    requestedCompanyId: parsedQuery.success
      ? (parsedQuery.data.companyId ?? parsedQuery.data.orgId)
      : undefined,
    periodKey: parsedQuery.success ? parsedQuery.data.periodKey : undefined,
    cohort: parsedQuery.success ? parsedQuery.data.cohort : undefined,
    tenureBand: parsedQuery.success ? parsedQuery.data.tenureBand : undefined,
    attemptedIndividualDrilldown,
    auditMeta,
  });

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }

    if (result.code === 'UNAUTHORIZED_ORG') {
      return (
        <OrcaPodView
          initialState={{
            kind: 'unauthorized_org',
            sessionUser: session.user,
            message: result.message,
            fallbackPath: result.fallbackPath,
            fallbackLabel: result.fallbackLabel,
          }}
        />
      );
    }

    if (result.code === 'FORBIDDEN_CROSS_ORG') {
      return (
        <OrcaPodView
          initialState={{
            kind: 'cross_org_forbidden',
            sessionUser: session.user,
            message: result.message,
          }}
        />
      );
    }

    return (
      <OrcaPodView
        initialState={{
          kind: 'load_failed',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  return (
    <OrcaPodView
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
