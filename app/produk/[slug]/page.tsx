import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { RDPU_COPY, RdpuProductDetailView } from '@/modules/investment';
import { getRdpuProductDetailBySession } from '@/modules/investment/server/rdpu-catalog-service';

export const metadata: Metadata = {
  title: 'Detail Produk RDPU | Orca Wealthtech',
  description:
    'Rincian informasi produk Reksa Dana Pasar Uang (RDPU), profil risiko, biaya, prospektus, dan sumber partner berizin OJK.',
};

interface ProdukDetailPageProps {
  params: {
    slug: string;
  };
}

/**
 * Thin route Detail Produk RDPU (PB-15: /produk/[slug]).
 * Memverifikasi sesi JWT dan otorisasi layanan investasi di server sebelum menampilkan detail.
 */
export default async function ProdukDetailPage({ params }: ProdukDetailPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const result = await getRdpuProductDetailBySession(session.user, params.slug);

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }

    if (result.code === 'NO_ACCESS') {
      return (
        <RdpuProductDetailView
          slug={params.slug}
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

    if (result.code === 'NOT_FOUND') {
      return (
        <RdpuProductDetailView
          slug={params.slug}
          initialState={{
            kind: 'not_found',
            sessionUser: session.user,
            message: result.message,
          }}
        />
      );
    }

    return (
      <RdpuProductDetailView
        slug={params.slug}
        initialState={{
          kind: 'load_failed',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  return (
    <RdpuProductDetailView
      slug={params.slug}
      initialState={{
        kind: 'ready',
        user: result.user,
        product: result.product,
        hasUnverifiedPartnerProducts: result.hasUnverifiedPartnerProducts,
        fetchedAt: result.fetchedAt,
      }}
    />
  );
}
