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
    'Ringkasan agregat kesejahteraan finansial tingkat organisasi khusus admin perusahaan berwenang.',
};

interface OrcaPodCompanyPageProps {
  params: { companyId: string };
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
 * Thin route pelindung akses lintas organisasi berbasis path (/orca-pod/[companyId]).
 * Validasi kewenangan `companyId` selalu dilakukan di server (A2) tanpa mempercayai input browser.
 */
export default async function OrcaPodByCompanyPage({
  params,
  searchParams,
}: OrcaPodCompanyPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const auditMeta = await readRequestAuditMeta();
  const attemptedIndividualDrilldown = hasForbiddenOrcaPodDrilldownRequest(searchParams);

  const parsedQuery = orcaPodQuerySchema.safeParse({
    companyId: params.companyId,
    periodKey: readSingleParam(searchParams?.period) ?? readSingleParam(searchParams?.periodKey),
    cohort: readSingleParam(searchParams?.cohort),
    tenureBand:
      readSingleParam(searchParams?.tenure) ?? readSingleParam(searchParams?.tenureBand),
  });

  const result = await getOrcaPodBySession(session.user, {
    requestedCompanyId: params.companyId,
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
