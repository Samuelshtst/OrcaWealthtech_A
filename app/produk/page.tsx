import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  normalizeRdpuCatalogFilter,
  RDPU_COPY,
  RdpuCatalogView,
} from '@/modules/investment';
import { getRdpuCatalogBySession } from '@/modules/investment/server/rdpu-catalog-service';

export const metadata: Metadata = {
  title: 'Produk Investasi RDPU | Orca Wealthtech',
  description:
    'Informasi katalog produk Reksa Dana Pasar Uang (RDPU) dari partner berizin OJK lengkap dengan profil risiko, biaya, dan status pembaruan data.',
};

interface ProdukPageProps {
  searchParams?: {
    search?: string | string[];
    partner?: string | string[];
    maxMinInvestment?: string | string[];
    sort?: string | string[];
  };
}

function readSingleParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Thin route Katalog Produk RDPU (PB-15: /produk).
 * Memverifikasi sesi JWT di server, memastikan otorisasi role karyawan & customer individu,
 * lalu mendelegasikan tampilan penuh ke modules/investment.
 */
export default async function ProdukPage({ searchParams }: ProdukPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const filter = normalizeRdpuCatalogFilter({
    search: readSingleParam(searchParams?.search),
    partnerCode: readSingleParam(searchParams?.partner),
    maxMinInvestment: readSingleParam(searchParams?.maxMinInvestment),
    sortBy: readSingleParam(searchParams?.sort),
  });

  const result = await getRdpuCatalogBySession(session.user, filter);

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }

    if (result.code === 'NO_ACCESS') {
      return (
        <RdpuCatalogView
          initialState={{
            kind: 'no_access',
            sessionUser: session.user,
            message: result.message,
            actionHref: result.actionHref ?? PROFILE_PATH,
            actionLabel: result.actionLabel ?? RDPU_COPY.af02Button,
          }}
        />
      );
    }

    return (
      <RdpuCatalogView
        initialState={{
          kind: 'load_failed',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  return (
    <RdpuCatalogView
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
