-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_hris_payroll_integrations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "providerName" TEXT NOT NULL,
    "environment" TEXT NOT NULL DEFAULT 'sandbox',
    "endpointUrl" TEXT NOT NULL,
    "authMethod" TEXT NOT NULL,
    "payrollCycleSchedule" TEXT NOT NULL DEFAULT 'monthly_25',
    "credentialSecretRef" TEXT NOT NULL,
    "credentialMaskedHint" TEXT,
    "status" TEXT NOT NULL DEFAULT 'disconnected',
    "lastTestedAt" DATETIME,
    "lastSyncAt" DATETIME,
    "lastErrorCode" TEXT,
    "lastErrorSummary" TEXT,
    "createdByUserId" TEXT,
    "updatedByUserId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "hris_payroll_integrations_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "hris_payroll_integrations_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "hris_payroll_integrations_updatedByUserId_fkey" FOREIGN KEY ("updatedByUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_hris_payroll_integrations" ("authMethod", "companyId", "createdAt", "createdByUserId", "credentialMaskedHint", "credentialSecretRef", "endpointUrl", "environment", "id", "lastErrorCode", "lastErrorSummary", "lastSyncAt", "lastTestedAt", "name", "providerName", "status", "updatedAt", "updatedByUserId") SELECT "authMethod", "companyId", "createdAt", "createdByUserId", "credentialMaskedHint", "credentialSecretRef", "endpointUrl", "environment", "id", "lastErrorCode", "lastErrorSummary", "lastSyncAt", "lastTestedAt", "name", "providerName", "status", "updatedAt", "updatedByUserId" FROM "hris_payroll_integrations";
DROP TABLE "hris_payroll_integrations";
ALTER TABLE "new_hris_payroll_integrations" RENAME TO "hris_payroll_integrations";
CREATE INDEX "hris_payroll_integrations_companyId_status_idx" ON "hris_payroll_integrations"("companyId", "status");
CREATE INDEX "hris_payroll_integrations_companyId_environment_idx" ON "hris_payroll_integrations"("companyId", "environment");
CREATE UNIQUE INDEX "hris_payroll_integrations_companyId_name_key" ON "hris_payroll_integrations"("companyId", "name");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
