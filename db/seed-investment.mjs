import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { upsertStandardProgramTermSeed } from '../modules/investment/server/program-term-seed.ts';
import { upsertRdpuSeedData } from '../modules/investment/server/rdpu-seed.ts';

const envPath = resolve(process.cwd(), '.env');
if (existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

const prisma = new PrismaClient();

async function main() {
  const [result, term] = await Promise.all([
    upsertRdpuSeedData(prisma),
    upsertStandardProgramTermSeed(prisma),
  ]);
  console.log(
    `[seed:investment] Selesai: ${result.partnersUpserted} partner, ${result.productsUpserted} produk investasi, & ketentuan program v${term.version} berhasil di-upsert.`
  );
}

main()
  .catch((error) => {
    console.error('[seed:investment] Gagal menjalankan seed katalog investasi:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
