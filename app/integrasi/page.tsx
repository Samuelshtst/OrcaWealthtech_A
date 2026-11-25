import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { HrisIntegrationView } from '@/modules/program';
import { getHrisIntegrationsBySession } from '@/modules/program/server/hris-integration-service';

export const metadata: Metadata = {
  title: 'Integrasi HRIS/Payroll (Mode Sandbox) | Orca Wealthtech',
  description:
    'Kelola, uji koneksi, dan jalankan sinkronisasi data simulasi HRIS/Payroll dalam Mode Sandbox di Orca Wealthtech.',
};

interface IntegrasiPageProps {
  searchParams?: Record<string, string | string[] | undefined>;
}

function readSingleParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Thin route Integrasi HRIS/Payroll Mode Sandbox (PB-14: /integrasi).
 * Memverifikasi sesi JWT (AF-01), mengizinkan admin perusahaan aktif atau petugas integrasi
 * berwenang (`company_integration_accesses`) (AF-02), menjaga batas lintas perusahaan (EF-02),
 * dan mendelegasikan tampilan penuh ke `modules/program`.
 */
export default async function IntegrasiPage({ searchParams }: IntegrasiPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const requestedCompanyId =
    readSingleParam(searchParams?.companyId) ?? readSingleParam(searchParams?.orgId);

  const result = await getHrisIntegrationsBySession(session.user, {
    requestedCompanyId,
  });

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }
    if (result.code === 'FORBIDDEN_NO_PERMISSION') {
      return (
        <HrisIntegrationView
          initialState={{
            kind: 'unauthorized_role',
            sessionUser: session.user,
            message: result.message,
            fallbackPath: result.fallbackPath,
            fallbackLabel: result.fallbackLabel,
          }}
        />
      );
    }
    if (result.code === 'FORBIDDEN_ORG_SCOPE') {
      return (
        <HrisIntegrationView
          initialState={{
            kind: 'cross_org_forbidden',
            sessionUser: session.user,
            message: result.message,
          }}
        />
      );
    }
    return (
      <HrisIntegrationView
        initialState={{
          kind: 'load_failed',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  return (
    <HrisIntegrationView
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
