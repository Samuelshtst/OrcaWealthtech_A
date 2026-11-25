import type { PrismaClient } from '@prisma/client';

export interface SeedProgramTermInput {
  version: string;
  title: string;
  summaryText: string;
  fullContent: string;
  riskDisclosureText: string;
  payrollProcessorName: string;
  investmentProcessorName: string;
  defaultContributionType: 'fixed_amount' | 'percentage';
  defaultAmountIdr: number | null;
  defaultPercentageBps: number | null;
  defaultFrequency: 'monthly' | 'biweekly';
  allowNominalContribution: boolean;
  allowPercentageContribution: boolean;
  minAmountIdr: number;
  maxAmountIdr: number;
  minPercentageBps: number;
  maxPercentageBps: number;
  payrollExecutionDay: number;
  payrollCutoffLeadDays: number;
  status: 'active';
  effectiveFrom: Date;
}

export const SEED_STANDARD_PROGRAM_TERM: SeedProgramTermInput = {
  version: '1.2',
  title: 'Ketentuan Program Investasi Berkala Karyawan via Payroll',
  summaryText:
    'Ringkasan hak dan kewajiban peserta serta proses pemotongan kontribusi berkala melalui payroll perusahaan ke produk Reksa Dana Pasar Uang (RDPU) pada mitra berizin OJK.',
  fullContent: [
    'Persetujuan diberikan secara eksplisit dan mandiri oleh karyawan peserta program yang bersangkutan; admin perusahaan tidak berwenang menyetujui atas nama karyawan.',
    'Pemotongan kontribusi berkala hanya diproses setelah Anda memilih produk RDPU, menetapkan nominal atau persentase per siklus payroll, dan mengonfirmasi persetujuan aktif ini.',
    'Orca Wealthtech bertindak sebagai penyedia infrastruktur teknologi informasi dan penerus instruksi; pengelolaan dana serta penempatan unit RDPU dilakukan oleh Manajer Investasi dan mitra berizin OJK.',
    'Informasi produk bersifat informatif dan netral, bukan jaminan imbal hasil maupun rekomendasi beli atau jual.',
    'Anda berhak mengubah nominal/persentase, mengganti pilihan produk RDPU, atau mencabut persetujuan dan menghentikan instruksi berkala kapan saja sebelum tanggal potong siklus payroll berikutnya.',
    'Setiap pemberian, perubahan, maupun pencabutan persetujuan dicatat beserta identitas akun, versi ketentuan, pilihan kontribusi, dan stempel waktu resmi sebagai bukti audit.',
  ].join('\n'),
  riskDisclosureText:
    'Nilai investasi dapat naik atau turun mengikuti pergerakan pasar instrumen pasar uang, perubahan suku bunga, kondisi likuiditas, serta risiko wanprestasi penerbit instrumen. Tidak ada jaminan imbal hasil.',
  payrollProcessorName: 'Perusahaan Mitra (Pemroses Payroll)',
  investmentProcessorName: 'Mitra Investasi Berizin OJK (APERD)',
  defaultContributionType: 'fixed_amount',
  defaultAmountIdr: 500_000,
  defaultPercentageBps: null,
  defaultFrequency: 'monthly',
  allowNominalContribution: true,
  allowPercentageContribution: true,
  minAmountIdr: 100_000,
  maxAmountIdr: 2_000_000,
  minPercentageBps: 100,
  maxPercentageBps: 1_000,
  payrollExecutionDay: 25,
  payrollCutoffLeadDays: 5,
  status: 'active',
  effectiveFrom: new Date('2026-11-01T00:00:00.000Z'),
};

/**
 * Upsert idempoten dokumen ketentuan standar global (`companyId: null`) untuk PB-16.
 */
export async function upsertStandardProgramTermSeed(db: PrismaClient): Promise<{
  termId: string;
  version: string;
  created: boolean;
}> {
  const existing = await db.investmentProgramTerm.findFirst({
    where: {
      companyId: null,
      version: SEED_STANDARD_PROGRAM_TERM.version,
    },
    select: { id: true, version: true },
  });

  if (existing) {
    await db.investmentProgramTerm.update({
      where: { id: existing.id },
      data: {
        title: SEED_STANDARD_PROGRAM_TERM.title,
        summaryText: SEED_STANDARD_PROGRAM_TERM.summaryText,
        fullContent: SEED_STANDARD_PROGRAM_TERM.fullContent,
        riskDisclosureText: SEED_STANDARD_PROGRAM_TERM.riskDisclosureText,
        payrollProcessorName: SEED_STANDARD_PROGRAM_TERM.payrollProcessorName,
        investmentProcessorName: SEED_STANDARD_PROGRAM_TERM.investmentProcessorName,
        defaultContributionType: SEED_STANDARD_PROGRAM_TERM.defaultContributionType,
        defaultAmountIdr: SEED_STANDARD_PROGRAM_TERM.defaultAmountIdr,
        defaultPercentageBps: SEED_STANDARD_PROGRAM_TERM.defaultPercentageBps,
        defaultFrequency: SEED_STANDARD_PROGRAM_TERM.defaultFrequency,
        allowNominalContribution: SEED_STANDARD_PROGRAM_TERM.allowNominalContribution,
        allowPercentageContribution: SEED_STANDARD_PROGRAM_TERM.allowPercentageContribution,
        minAmountIdr: SEED_STANDARD_PROGRAM_TERM.minAmountIdr,
        maxAmountIdr: SEED_STANDARD_PROGRAM_TERM.maxAmountIdr,
        minPercentageBps: SEED_STANDARD_PROGRAM_TERM.minPercentageBps,
        maxPercentageBps: SEED_STANDARD_PROGRAM_TERM.maxPercentageBps,
        payrollExecutionDay: SEED_STANDARD_PROGRAM_TERM.payrollExecutionDay,
        payrollCutoffLeadDays: SEED_STANDARD_PROGRAM_TERM.payrollCutoffLeadDays,
        status: SEED_STANDARD_PROGRAM_TERM.status,
        effectiveFrom: SEED_STANDARD_PROGRAM_TERM.effectiveFrom,
      },
    });
    return { termId: existing.id, version: existing.version, created: false };
  }

  const created = await db.investmentProgramTerm.create({
    data: {
      companyId: null,
      productId: null,
      version: SEED_STANDARD_PROGRAM_TERM.version,
      title: SEED_STANDARD_PROGRAM_TERM.title,
      summaryText: SEED_STANDARD_PROGRAM_TERM.summaryText,
      fullContent: SEED_STANDARD_PROGRAM_TERM.fullContent,
      riskDisclosureText: SEED_STANDARD_PROGRAM_TERM.riskDisclosureText,
      payrollProcessorName: SEED_STANDARD_PROGRAM_TERM.payrollProcessorName,
      investmentProcessorName: SEED_STANDARD_PROGRAM_TERM.investmentProcessorName,
      defaultContributionType: SEED_STANDARD_PROGRAM_TERM.defaultContributionType,
      defaultAmountIdr: SEED_STANDARD_PROGRAM_TERM.defaultAmountIdr,
      defaultPercentageBps: SEED_STANDARD_PROGRAM_TERM.defaultPercentageBps,
      defaultFrequency: SEED_STANDARD_PROGRAM_TERM.defaultFrequency,
      allowNominalContribution: SEED_STANDARD_PROGRAM_TERM.allowNominalContribution,
      allowPercentageContribution: SEED_STANDARD_PROGRAM_TERM.allowPercentageContribution,
      minAmountIdr: SEED_STANDARD_PROGRAM_TERM.minAmountIdr,
      maxAmountIdr: SEED_STANDARD_PROGRAM_TERM.maxAmountIdr,
      minPercentageBps: SEED_STANDARD_PROGRAM_TERM.minPercentageBps,
      maxPercentageBps: SEED_STANDARD_PROGRAM_TERM.maxPercentageBps,
      payrollExecutionDay: SEED_STANDARD_PROGRAM_TERM.payrollExecutionDay,
      payrollCutoffLeadDays: SEED_STANDARD_PROGRAM_TERM.payrollCutoffLeadDays,
      status: SEED_STANDARD_PROGRAM_TERM.status,
      effectiveFrom: SEED_STANDARD_PROGRAM_TERM.effectiveFrom,
    },
    select: { id: true, version: true },
  });

  return { termId: created.id, version: created.version, created: true };
}

/**
 * Auto-seed idempoten saat tabel `investment_program_terms` masih kosong sama sekali.
 * Jika sudah ada record (termasuk bila seluruh versi sengaja diarsipkan untuk uji EF-01),
 * fungsi ini tidak menimpa data agar perilaku EF-01 tetap akurat.
 */
export async function ensureProgramTermSeeded(db: PrismaClient): Promise<boolean> {
  const count = await db.investmentProgramTerm.count();
  if (count > 0) {
    return false;
  }

  await upsertStandardProgramTermSeed(db);
  return true;
}
