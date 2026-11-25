import type { PrismaClient } from '@prisma/client';

export interface SeedInvestmentPartnerInput {
  code: string;
  name: string;
  licenseAuthority: string | null;
  licenseNumber: string | null;
  verificationStatus: 'pending' | 'verified' | 'suspended';
  isActive: boolean;
  verifiedAt: Date | null;
}

export interface SeedInvestmentProductInput {
  partnerCode: string;
  productCode: string;
  slug: string;
  name: string;
  category: 'rdpu' | 'fixed_income' | 'balanced' | 'equity' | 'other';
  isMvpEligible: boolean;
  status: 'active' | 'inactive' | 'archived';
  summary: string | null;
  riskLevel: 'low' | 'moderate' | 'high' | null;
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
  sourceSyncStatus: 'up_to_date' | 'stale' | 'sync_failed';
  sourceUpdatedAt: Date | null;
  lastSyncAttemptAt: Date | null;
  lastSyncErrorCode: string | null;
  availableForEmployee: boolean;
  availableForIndividual: boolean;
}

export const SEED_INVESTMENT_PARTNERS: readonly SeedInvestmentPartnerInput[] = [
  {
    code: 'MITRA-INV-ORCA-01',
    name: 'PT Mitra Investasi Nusantara (APERD)',
    licenseAuthority: 'OJK',
    licenseNumber: 'KEP-142/PM.21/2023',
    verificationStatus: 'verified',
    isActive: true,
    verifiedAt: new Date('2026-10-15T02:00:00.000Z'),
  },
  {
    code: 'MITRA-INV-ORCA-02',
    name: 'PT Cakrawala Aset Digital (APERD)',
    licenseAuthority: 'OJK',
    licenseNumber: 'KEP-089/PM.21/2024',
    verificationStatus: 'verified',
    isActive: true,
    verifiedAt: new Date('2026-10-20T02:00:00.000Z'),
  },
  {
    code: 'MITRA-INV-PENDING-03',
    name: 'PT Mitra Katalog Pending',
    licenseAuthority: 'OJK',
    licenseNumber: null,
    verificationStatus: 'pending',
    isActive: true,
    verifiedAt: null,
  },
] as const;

export const SEED_INVESTMENT_PRODUCTS: readonly SeedInvestmentProductInput[] = [
  {
    partnerCode: 'MITRA-INV-ORCA-01',
    productCode: 'RDPU-KLN-001',
    slug: 'rdpu-kas-likuid-nusantara',
    name: 'RDPU Kas Likuid Nusantara',
    category: 'rdpu',
    isMvpEligible: true,
    status: 'active',
    summary:
      'Reksa dana pasar uang yang berinvestasi 100% pada instrumen pasar uang dalam negeri dan/atau efek bersifat utang berjangka waktu kurang dari 1 tahun serta deposito perbankan.',
    riskLevel: 'low',
    riskDisclosure:
      'Memiliki risiko pasar (perubahan nilai aktiva bersih), risiko likuiditas, risiko perubahan suku bunga, dan risiko wanprestasi penerbit instrumen pasar uang.',
    investmentManager: 'PT Nusantara Manajemen Investasi',
    custodianBank: 'PT Bank Central Asia Tbk',
    historicalReturn1YrBps: 485,
    historicalReturnPeriod: '1 Tahun',
    historicalReturnAsOf: new Date('2026-11-20T09:00:00.000Z'),
    managementFeeText: '0,25%/tahun',
    managementFeeBps: 25,
    otherFeeText: null, // Skenario AF-06 parsial: sumber tidak menyediakan rincian biaya lain
    minimumInvestmentIdr: 50000,
    prospectusSummary:
      'Kebijakan investasi 100% pada instrumen pasar uang dalam negeri termasuk Sertifikat Bank Indonesia, deposito berjangka, dan obligasi korporasi dengan sisa jatuh tempo kurang dari 1 tahun. Pencairan unit diproses paling lambat T+2 hari bursa sesuai ketentuan Bank Kustodian.',
    prospectusUrl: 'https://mitrainvestasi.example.id/prospektus/rdpu-kas-likuid-nusantara',
    sourceSyncStatus: 'up_to_date',
    sourceUpdatedAt: new Date('2026-11-23T02:00:00.000Z'),
    lastSyncAttemptAt: new Date('2026-11-23T02:00:00.000Z'),
    lastSyncErrorCode: null,
    availableForEmployee: true,
    availableForIndividual: true,
  },
  {
    partnerCode: 'MITRA-INV-ORCA-02',
    productCode: 'RDPU-DPU-002',
    slug: 'rdpu-dana-pasar-uang-cakrawala',
    name: 'RDPU Dana Pasar Uang Cakrawala',
    category: 'rdpu',
    isMvpEligible: true,
    status: 'active',
    summary:
      'Reksa dana pasar uang untuk kebutuhan pengelolaan kas jangka pendek dengan alokasi terdiversifikasi pada deposito bank buku IV dan efek utang jangka pendek berperingkat investasi.',
    riskLevel: 'low',
    riskDisclosure:
      'Nilai unit penyertaan dapat berfluktuasi akibat perubahan tingkat suku bunga, kondisi likuiditas pasar uang, dan risiko kredit dari pihak penerbit efek utang.',
    investmentManager: 'PT Cakrawala Aset Manajemen',
    custodianBank: 'PT Bank Mandiri (Persero) Tbk',
    historicalReturn1YrBps: 512,
    historicalReturnPeriod: '1 Tahun',
    historicalReturnAsOf: new Date('2026-11-20T09:00:00.000Z'),
    managementFeeText: '0,30%/tahun',
    managementFeeBps: 30,
    otherFeeText: 'Biaya pembelian 0%, biaya penjualan kembali 0%',
    minimumInvestmentIdr: 100000,
    prospectusSummary:
      'Dikelola secara aktif pada instrumen pasar uang rupiah yang diterbitkan sesuai peraturan OJK dengan fokus likuiditas harian. Biaya kustodian maksimal 0,10% per tahun dibebankan pada reksa dana sesuai prospektus resmi.',
    prospectusUrl: 'https://cakrawalaaset.example.id/prospektus/rdpu-dana-pasar-uang-cakrawala',
    sourceSyncStatus: 'up_to_date',
    sourceUpdatedAt: new Date('2026-11-23T02:00:00.000Z'),
    lastSyncAttemptAt: new Date('2026-11-23T02:00:00.000Z'),
    lastSyncErrorCode: null,
    availableForEmployee: true,
    availableForIndividual: true,
  },
  {
    partnerCode: 'MITRA-INV-ORCA-01',
    productCode: 'RDPU-SLA-003',
    slug: 'rdpu-syariah-likuid-amanah',
    name: 'RDPU Syariah Likuid Amanah',
    category: 'rdpu',
    isMvpEligible: true,
    status: 'active',
    summary:
      'Reksa dana pasar uang berbasis prinsip syariah yang berinvestasi pada instrumen pasar uang syariah, deposito mudharabah, dan sukuk berjangka waktu kurang dari 1 tahun.',
    riskLevel: 'low',
    riskDisclosure:
      'Mengandung risiko pasar, risiko perubahan tingkat bagi hasil, risiko likuiditas, risiko wanprestasi, serta risiko penyesuaian portofolio terhadap daftar efek syariah.',
    investmentManager: 'PT Amanah Investasi Syariah',
    custodianBank: 'PT Bank Syariah Indonesia Tbk',
    historicalReturn1YrBps: 465,
    historicalReturnPeriod: '1 Tahun',
    historicalReturnAsOf: new Date('2026-11-19T09:00:00.000Z'),
    managementFeeText: '0,20%/tahun',
    managementFeeBps: 20,
    otherFeeText: 'Biaya pengalihan 0%',
    minimumInvestmentIdr: 10000,
    prospectusSummary:
      'Seluruh instrumen penempatan memenuhi prinsip syariah di pasar modal dan diawasi oleh Dewan Pengawas Syariah. Cocok dipelajari oleh investor yang mengutamakan instrumen likuid berbasis syariah dengan minimum partisipasi terjangkau.',
    prospectusUrl: 'https://mitrainvestasi.example.id/prospektus/rdpu-syariah-likuid-amanah',
    sourceSyncStatus: 'up_to_date',
    sourceUpdatedAt: new Date('2026-11-23T02:00:00.000Z'),
    lastSyncAttemptAt: new Date('2026-11-23T02:00:00.000Z'),
    lastSyncErrorCode: null,
    availableForEmployee: true,
    availableForIndividual: true,
  },
  {
    partnerCode: 'MITRA-INV-ORCA-02',
    productCode: 'RDPU-PKK-004',
    slug: 'rdpu-prima-koperasi-karyawan',
    name: 'RDPU Prima Koperasi Karyawan',
    category: 'rdpu',
    isMvpEligible: true,
    status: 'active',
    summary:
      'Reksa dana pasar uang yang disediakan melalui program kemitraan korporasi bagi karyawan peserta aktif untuk penempatan dana jangka pendek pada instrumen pasar uang dalam negeri.',
    riskLevel: 'low',
    riskDisclosure: null, // Skenario AF-06: uraian risiko dari sumber belum lengkap
    investmentManager: 'PT Prima Kapital Manajemen',
    custodianBank: 'PT Bank Negara Indonesia (Persero) Tbk',
    historicalReturn1YrBps: null, // Skenario AF-06: data historis tidak tersedia -> tidak dikarang
    historicalReturnPeriod: null,
    historicalReturnAsOf: null,
    managementFeeText: null, // Skenario AF-06: biaya pengelolaan tidak tersedia
    managementFeeBps: null,
    otherFeeText: null,
    minimumInvestmentIdr: 50000,
    prospectusSummary:
      'Ringkasan prospektus resmi tersedia melalui dokumen partner untuk peserta karyawan perusahaan mitra. Data pembaruan berkala sedang menunggu sinkronisasi ulang dari sumber partner.',
    prospectusUrl: null,
    sourceSyncStatus: 'sync_failed', // Skenario AF-05: pembaruan gagal -> tampil data terakhir + timestamp
    sourceUpdatedAt: new Date('2026-11-22T02:00:00.000Z'),
    lastSyncAttemptAt: new Date('2026-11-23T02:00:00.000Z'),
    lastSyncErrorCode: 'PARTNER_SYNC_TIMEOUT',
    availableForEmployee: true,
    availableForIndividual: false, // Khusus tipe akun karyawan (uji akses berbasis tipe akun)
  },
  // Produk Non-RDPU (Guardrail AC-3 / AF-07: tidak boleh ditawarkan di katalog MVP)
  {
    partnerCode: 'MITRA-INV-ORCA-01',
    productCode: 'RDPT-STB-005',
    slug: 'reksa-dana-pendapatan-tetap-stabil',
    name: 'Reksa Dana Pendapatan Tetap Stabil',
    category: 'fixed_income',
    isMvpEligible: false,
    status: 'active',
    summary: 'Reksa dana pendapatan tetap berbasis obligasi pemerintah dan korporasi jangka menengah.',
    riskLevel: 'moderate',
    riskDisclosure: 'Memiliki risiko fluktuasi harga obligasi dan perubahan suku bunga.',
    investmentManager: 'PT Nusantara Manajemen Investasi',
    custodianBank: 'PT Bank Central Asia Tbk',
    historicalReturn1YrBps: 640,
    historicalReturnPeriod: '1 Tahun',
    historicalReturnAsOf: new Date('2026-11-20T09:00:00.000Z'),
    managementFeeText: '1,00%/tahun',
    managementFeeBps: 100,
    otherFeeText: null,
    minimumInvestmentIdr: 100000,
    prospectusSummary: 'Di luar cakupan katalog MVP RDPU.',
    prospectusUrl: null,
    sourceSyncStatus: 'up_to_date',
    sourceUpdatedAt: new Date('2026-11-23T02:00:00.000Z'),
    lastSyncAttemptAt: new Date('2026-11-23T02:00:00.000Z'),
    lastSyncErrorCode: null,
    availableForEmployee: true,
    availableForIndividual: true,
  },
  {
    partnerCode: 'MITRA-INV-ORCA-02',
    productCode: 'RDS-PTB-006',
    slug: 'reksa-dana-saham-pertumbuhan',
    name: 'Reksa Dana Saham Pertumbuhan',
    category: 'equity',
    isMvpEligible: false,
    status: 'active',
    summary: 'Reksa dana saham berfokus pada emiten berkapitalisasi besar di Bursa Efek Indonesia.',
    riskLevel: 'high',
    riskDisclosure: 'Memiliki volatilitas tinggi mengikuti pergerakan pasar saham.',
    investmentManager: 'PT Cakrawala Aset Manajemen',
    custodianBank: 'PT Bank Mandiri (Persero) Tbk',
    historicalReturn1YrBps: 1120,
    historicalReturnPeriod: '1 Tahun',
    historicalReturnAsOf: new Date('2026-11-20T09:00:00.000Z'),
    managementFeeText: '2,00%/tahun',
    managementFeeBps: 200,
    otherFeeText: null,
    minimumInvestmentIdr: 100000,
    prospectusSummary: 'Di luar cakupan katalog MVP RDPU.',
    prospectusUrl: null,
    sourceSyncStatus: 'up_to_date',
    sourceUpdatedAt: new Date('2026-11-23T02:00:00.000Z'),
    lastSyncAttemptAt: new Date('2026-11-23T02:00:00.000Z'),
    lastSyncErrorCode: null,
    availableForEmployee: true,
    availableForIndividual: true,
  },
  // Produk dari partner belum terverifikasi (Guardrail AF-08: disembunyikan + banner info)
  {
    partnerCode: 'MITRA-INV-PENDING-03',
    productCode: 'RDPU-PND-007',
    slug: 'rdpu-mitra-pending',
    name: 'RDPU Mitra Pending',
    category: 'rdpu',
    isMvpEligible: true,
    status: 'active',
    summary: 'Produk RDPU yang menunggu verifikasi izin resmi partner sebelum ditayangkan aktif.',
    riskLevel: 'low',
    riskDisclosure: 'Risiko pasar, likuiditas, dan suku bunga.',
    investmentManager: 'PT Pending Manajemen Investasi',
    custodianBank: 'PT Bank CIMB Niaga Tbk',
    historicalReturn1YrBps: 440,
    historicalReturnPeriod: '1 Tahun',
    historicalReturnAsOf: new Date('2026-11-20T09:00:00.000Z'),
    managementFeeText: '0,25%/tahun',
    managementFeeBps: 25,
    otherFeeText: null,
    minimumInvestmentIdr: 50000,
    prospectusSummary: 'Menunggu verifikasi sumber partner.',
    prospectusUrl: null,
    sourceSyncStatus: 'up_to_date',
    sourceUpdatedAt: new Date('2026-11-23T02:00:00.000Z'),
    lastSyncAttemptAt: new Date('2026-11-23T02:00:00.000Z'),
    lastSyncErrorCode: null,
    availableForEmployee: true,
    availableForIndividual: true,
  },
] as const;

export async function upsertRdpuSeedData(db: PrismaClient): Promise<{
  partnersUpserted: number;
  productsUpserted: number;
}> {
  const partnerIdByCode = new Map<string, string>();

  for (const partner of SEED_INVESTMENT_PARTNERS) {
    const saved = await db.investmentPartner.upsert({
      where: { code: partner.code },
      update: {
        name: partner.name,
        licenseAuthority: partner.licenseAuthority,
        licenseNumber: partner.licenseNumber,
        verificationStatus: partner.verificationStatus,
        isActive: partner.isActive,
        verifiedAt: partner.verifiedAt,
      },
      create: {
        code: partner.code,
        name: partner.name,
        licenseAuthority: partner.licenseAuthority,
        licenseNumber: partner.licenseNumber,
        verificationStatus: partner.verificationStatus,
        isActive: partner.isActive,
        verifiedAt: partner.verifiedAt,
      },
      select: { id: true, code: true },
    });
    partnerIdByCode.set(saved.code, saved.id);
  }

  let productsUpserted = 0;

  for (const product of SEED_INVESTMENT_PRODUCTS) {
    const partnerId = partnerIdByCode.get(product.partnerCode);
    if (!partnerId) continue;

    await db.investmentProduct.upsert({
      where: { productCode: product.productCode },
      update: {
        partnerId,
        slug: product.slug,
        name: product.name,
        category: product.category,
        isMvpEligible: product.isMvpEligible,
        status: product.status,
        summary: product.summary,
        riskLevel: product.riskLevel,
        riskDisclosure: product.riskDisclosure,
        investmentManager: product.investmentManager,
        custodianBank: product.custodianBank,
        historicalReturn1YrBps: product.historicalReturn1YrBps,
        historicalReturnPeriod: product.historicalReturnPeriod,
        historicalReturnAsOf: product.historicalReturnAsOf,
        managementFeeText: product.managementFeeText,
        managementFeeBps: product.managementFeeBps,
        otherFeeText: product.otherFeeText,
        minimumInvestmentIdr: product.minimumInvestmentIdr,
        prospectusSummary: product.prospectusSummary,
        prospectusUrl: product.prospectusUrl,
        sourceSyncStatus: product.sourceSyncStatus,
        sourceUpdatedAt: product.sourceUpdatedAt,
        lastSyncAttemptAt: product.lastSyncAttemptAt,
        lastSyncErrorCode: product.lastSyncErrorCode,
        availableForEmployee: product.availableForEmployee,
        availableForIndividual: product.availableForIndividual,
      },
      create: {
        partnerId,
        productCode: product.productCode,
        slug: product.slug,
        name: product.name,
        category: product.category,
        isMvpEligible: product.isMvpEligible,
        status: product.status,
        summary: product.summary,
        riskLevel: product.riskLevel,
        riskDisclosure: product.riskDisclosure,
        investmentManager: product.investmentManager,
        custodianBank: product.custodianBank,
        historicalReturn1YrBps: product.historicalReturn1YrBps,
        historicalReturnPeriod: product.historicalReturnPeriod,
        historicalReturnAsOf: product.historicalReturnAsOf,
        managementFeeText: product.managementFeeText,
        managementFeeBps: product.managementFeeBps,
        otherFeeText: product.otherFeeText,
        minimumInvestmentIdr: product.minimumInvestmentIdr,
        prospectusSummary: product.prospectusSummary,
        prospectusUrl: product.prospectusUrl,
        sourceSyncStatus: product.sourceSyncStatus,
        sourceUpdatedAt: product.sourceUpdatedAt,
        lastSyncAttemptAt: product.lastSyncAttemptAt,
        lastSyncErrorCode: product.lastSyncErrorCode,
        availableForEmployee: product.availableForEmployee,
        availableForIndividual: product.availableForIndividual,
      },
    });
    productsUpserted += 1;
  }

  return {
    partnersUpserted: partnerIdByCode.size,
    productsUpserted,
  };
}

/**
 * Auto-seed idempoten saat tabel katalog investasi masih kosong.
 * Hanya berjalan bila `investment_partners` dan `investment_products` keduanya kosong,
 * sehingga skenario pengujian AF-03 (katalog dikosongkan sengaja / tanpa produk RDPU) tetap dihormati.
 */
export async function ensureRdpuCatalogSeeded(db: PrismaClient): Promise<boolean> {
  const [partnerCount, productCount] = await Promise.all([
    db.investmentPartner.count(),
    db.investmentProduct.count(),
  ]);

  if (partnerCount > 0 || productCount > 0) {
    return false;
  }

  await upsertRdpuSeedData(db);
  return true;
}
