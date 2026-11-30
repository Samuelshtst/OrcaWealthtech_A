import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { upsertSonarSeedData } from '../modules/dashboard/server/orca-sonar-seed.ts';

const envPath = resolve(process.cwd(), '.env');
if (existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

const prisma = new PrismaClient();

async function main() {
  const result = await upsertSonarSeedData(prisma);
  console.log(
    `[seed:sonar] Selesai: ${result.contentsUpserted} konten Orca Sonar (${result.publishedCount} berstatus PUBLISHED) berhasil di-upsert.`
  );
}

main()
  .catch((error) => {
    console.error('[seed:sonar] Gagal menjalankan seed Orca Sonar:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
