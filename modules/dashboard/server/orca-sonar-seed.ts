import type { PrismaClient } from '@prisma/client';

export interface SeedSonarContentInput {
  slug: string;
  title: string;
  summary: string | null;
  bodyContent: string;
  contentType: 'ARTICLE' | 'BEHAVIORAL_REMINDER' | 'RISK_LITERACY';
  category: 'CONSISTENCY' | 'RISK_UNDERSTANDING' | 'EMERGENCY_HABIT' | 'GENERAL_LITERACY' | null;
  sourceName: string | null;
  sourceUrl: string | null;
  publishedAt: Date | null;
  effectiveUntil: Date | null;
  status: 'DRAFT' | 'PUBLISHED' | 'RETRACTED' | 'ARCHIVED';
  targetAudience: 'ALL_INVESTORS' | 'EMPLOYEE_ONLY' | 'INDIVIDUAL_ONLY';
  /** Slug produk RDPU PB-15 opsional sebagai referensi informasi edukatif (bukan rekomendasi). */
  relatedProductSlug: string | null;
}

/**
 * Kumpulan materi edukasi finansial singkat dan pengingat perilaku netral PB-22 (Orca Sonar).
 * Seluruh materi bebas dari rekomendasi beli/jual personal dan jaminan imbal hasil (AC-1 & AC-2).
 */
export const SEED_SONAR_CONTENTS: readonly SeedSonarContentInput[] = [
  {
    slug: 'kebiasaan-menabung-rutin',
    title: 'Kebiasaan Menabung Rutin',
    summary:
      'Menyisihkan sebagian penghasilan secara berkala membantu membentuk disiplin keuangan jangka panjang.',
    bodyContent: [
      'Menyisihkan sebagian penghasilan secara rutin membantu membangun kebiasaan finansial yang konsisten dari waktu ke waktu.',
      'Mulailah dari jumlah yang terasa ringan bagi arus kas bulanan Anda, lalu tinjau kembali secara berkala sesuai perubahan kebutuhan hidup.',
      'Nilai investasi dapat naik dan turun mengikuti kondisi pasar, sehingga hasil di masa lalu tidak menjamin hasil di masa depan.',
    ].join('\n\n'),
    contentType: 'ARTICLE',
    category: 'CONSISTENCY',
    sourceName: 'Tim Edukasi Orca',
    sourceUrl: null,
    publishedAt: new Date('2026-10-12T02:00:00.000Z'),
    effectiveUntil: null,
    status: 'PUBLISHED',
    targetAudience: 'ALL_INVESTORS',
    relatedProductSlug: 'rdpu-kas-likuid-nusantara',
  },
  {
    slug: 'mengenal-risiko-investasi-rdpu',
    title: 'Mengenal Risiko Investasi & Profil RDPU',
    summary:
      'Pahami karakteristik Reksa Dana Pasar Uang (RDPU), risiko nilai, serta pentingnya membaca prospektus resmi.',
    bodyContent: [
      'Setiap instrumen investasi memiliki risiko, termasuk Reksa Dana Pasar Uang (RDPU). Memahami jenis risiko membantu Anda menilai kenyamanan terhadap fluktuasi nilai.',
      'RDPU menempatkan dana pada instrumen pasar uang dan/atau efek bersifat utang dengan jatuh tempo kurang dari satu tahun. Meski umumnya berfluktuasi lebih rendah dibandingkan saham, nilai aset bersih (NAB) tetap dapat berubah dan tidak dijamin oleh lembaga penjamin simpanan.',
      'Pelajari karakteristik produk, biaya pengelolaan, dan keterbukaan risiko pada informasi resmi dari penyedia produk sebelum Anda mengambil keputusan apa pun.',
    ].join('\n\n'),
    contentType: 'RISK_LITERACY',
    category: 'RISK_UNDERSTANDING',
    // Sengaja null untuk memverifikasi skenario A2 (sumber/tanggal tidak tersedia tanpa dikarang) sesuai wf22 & mo22.
    sourceName: null,
    sourceUrl: null,
    publishedAt: null,
    effectiveUntil: null,
    status: 'PUBLISHED',
    targetAudience: 'ALL_INVESTORS',
    relatedProductSlug: 'rdpu-kas-likuid-nusantara',
  },
  {
    slug: 'tujuan-dan-kebiasaan-keuangan',
    title: 'Tujuan dan Kebiasaan Keuangan',
    summary:
      'Menuliskan target dan meninjaunya secara berkala membantu Anda menjaga ritme pengelolaan keuangan pribadi.',
    bodyContent: [
      'Tujuan finansial yang jelas — seperti dana darurat, dana pendidikan, atau persiapan masa depan — dapat membantu Anda memahami prioritas dan menjaga konsistensi.',
      'Luangkan waktu beberapa menit setiap bulan untuk meninjau apakah target nominal dan tenggat waktu masih selaras dengan kondisi keuangan Anda saat ini.',
      'Orca Goals adalah alat bantu pencatatan perencanaan dan tidak menjamin pencapaian tujuan finansial tertentu.',
    ].join('\n\n'),
    contentType: 'ARTICLE',
    category: 'EMERGENCY_HABIT',
    sourceName: 'Tim Edukasi Orca',
    sourceUrl: null,
    publishedAt: new Date('2026-11-03T02:00:00.000Z'),
    effectiveUntil: null,
    status: 'PUBLISHED',
    targetAudience: 'ALL_INVESTORS',
    relatedProductSlug: null,
  },
  {
    slug: 'persiapan-menjelang-siklus-payroll',
    title: 'Meninjau Rencana Menjelang Siklus Payroll',
    summary:
      'Catatan berkala untuk membantu karyawan memahami batas cut-off dan memastikan alokasi anggaran tetap nyaman.',
    bodyContent: [
      'Bagi karyawan peserta program, siklus payroll berjalan mengikuti jadwal yang ditetapkan perusahaan beserta tanggal batas cut-off untuk setiap perubahan instruksi.',
      'Menjelang tanggal cut-off, Anda dapat meninjau kembali kebutuhan pengeluaran bulan berjalan agar alokasi investasi berkala tetap berada dalam batas yang nyaman bagi Anda.',
      'Pengingat ini bersifat informatif semata. Anda bebas mempertahankan, mengubah, menjeda, atau mengabaikan pengingat ini tanpa hambatan terhadap instruksi yang valid.',
    ].join('\n\n'),
    contentType: 'BEHAVIORAL_REMINDER',
    category: 'CONSISTENCY',
    sourceName: 'Tim Edukasi Orca',
    sourceUrl: null,
    publishedAt: new Date('2026-11-18T02:00:00.000Z'),
    effectiveUntil: null,
    status: 'PUBLISHED',
    targetAudience: 'EMPLOYEE_ONLY',
    relatedProductSlug: null,
  },
  {
    slug: 'menjaga-konsistensi-kebiasaan-berkala',
    title: 'Menjaga Konsistensi Kebiasaan Berkala',
    summary:
      'Apresiasi langkah kecil yang konsisten serta cara tetap tenang menghadapi perubahan nilai investasi.',
    bodyContent: [
      'Menjalankan kebiasaan menyisihkan dana secara berkala selama beberapa periode berturut-turut menunjukkan komitmen positif terhadap perencanaan keuangan pribadi Anda.',
      'Dalam jangka panjang, disiplin mengevaluasi anggaran jauh lebih penting daripada mencoba menebak pergerakan pasar dalam jangka pendek.',
      'Tetap perhatikan bahwa seluruh produk investasi mengandung risiko fluktuasi nilai dan kinerja historis tidak mencerminkan jaminan hasil di masa depan.',
    ].join('\n\n'),
    contentType: 'BEHAVIORAL_REMINDER',
    category: 'CONSISTENCY',
    sourceName: 'Tim Edukasi Orca',
    sourceUrl: null,
    publishedAt: new Date('2026-11-24T02:00:00.000Z'),
    effectiveUntil: null,
    status: 'PUBLISHED',
    targetAudience: 'ALL_INVESTORS',
    relatedProductSlug: null,
  },
  {
    slug: 'memahami-likuiditas-dan-dana-darurat',
    title: 'Memahami Likuiditas dan Kebiasaan Dana Darurat',
    summary:
      'Mengenal perbedaan antara dana likuid harian, dana darurat, dan karakteristik pencairan instrumen pasar uang.',
    bodyContent: [
      'Dana darurat sebaiknya disiapkan secara bertahap agar Anda memiliki cadangan saat menghadapi kebutuhan tak terduga tanpa mengganggu kewajiban rutin.',
      'Ketika mempelajari instrumen pasar uang seperti RDPU, perhatikan ketentuan waktu pencairan (settlement) dan biaya transaksi yang tercantum pada informasi resmi Manajer Investasi serta mitra berizin.',
      'Informasi ini disajikan untuk memperluas wawasan literasi keuangan Anda dan bukan merupakan saran pemilihan produk tertentu.',
    ].join('\n\n'),
    contentType: 'RISK_LITERACY',
    category: 'EMERGENCY_HABIT',
    sourceName: 'Modul Literasi Keuangan Orca',
    sourceUrl: null,
    publishedAt: new Date('2026-11-28T02:00:00.000Z'),
    effectiveUntil: null,
    status: 'PUBLISHED',
    targetAudience: 'ALL_INVESTORS',
    relatedProductSlug: 'rdpu-kas-likuid-nusantara',
  },
  {
    slug: 'arsip-materi-dicabut-2025',
    title: 'Catatan Literasi Arsip (Tidak Lagi Berlaku)',
    summary: 'Materi arsip untuk validasi status konten tidak tersedia (A5).',
    bodyContent:
      'Materi ini telah ditarik dari publikasi aktif karena pembaruan kurasi literasi keuangan.',
    contentType: 'ARTICLE',
    category: 'GENERAL_LITERACY',
    sourceName: 'Tim Edukasi Orca',
    sourceUrl: null,
    publishedAt: new Date('2025-11-01T02:00:00.000Z'),
    effectiveUntil: new Date('2026-01-01T00:00:00.000Z'),
    status: 'RETRACTED',
    targetAudience: 'ALL_INVESTORS',
    relatedProductSlug: null,
  },
] as const;

export interface UpsertSonarSeedResult {
  contentsUpserted: number;
  publishedCount: number;
}

/**
 * Menyemai seluruh materi edukasi dan konten pengingat perilaku PB-22 secara idempoten (upsert by slug).
 */
export async function upsertSonarSeedData(
  prisma: PrismaClient
): Promise<UpsertSonarSeedResult> {
  const productSlugs = Array.from(
    new Set(
      SEED_SONAR_CONTENTS.map((item) => item.relatedProductSlug).filter(
        (slug): slug is string => Boolean(slug)
      )
    )
  );

  const products =
    productSlugs.length > 0
      ? await prisma.investmentProduct.findMany({
          where: { slug: { in: productSlugs } },
          select: { id: true, slug: true },
        })
      : [];

  const productIdBySlug = new Map(products.map((product) => [product.slug, product.id]));

  let contentsUpserted = 0;
  let publishedCount = 0;

  for (const item of SEED_SONAR_CONTENTS) {
    const relatedProductId = item.relatedProductSlug
      ? productIdBySlug.get(item.relatedProductSlug) ?? null
      : null;

    await prisma.sonarContent.upsert({
      where: { slug: item.slug },
      update: {
        title: item.title,
        summary: item.summary,
        bodyContent: item.bodyContent,
        contentType: item.contentType,
        category: item.category,
        sourceName: item.sourceName,
        sourceUrl: item.sourceUrl,
        publishedAt: item.publishedAt,
        effectiveUntil: item.effectiveUntil,
        status: item.status,
        targetAudience: item.targetAudience,
        relatedProductId,
      },
      create: {
        slug: item.slug,
        title: item.title,
        summary: item.summary,
        bodyContent: item.bodyContent,
        contentType: item.contentType,
        category: item.category,
        sourceName: item.sourceName,
        sourceUrl: item.sourceUrl,
        publishedAt: item.publishedAt,
        effectiveUntil: item.effectiveUntil,
        status: item.status,
        targetAudience: item.targetAudience,
        relatedProductId,
      },
    });

    contentsUpserted += 1;
    if (item.status === 'PUBLISHED') {
      publishedCount += 1;
    }
  }

  return {
    contentsUpserted,
    publishedCount,
  };
}
