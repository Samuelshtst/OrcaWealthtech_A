-- CreateTable
CREATE TABLE "company_profiles" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "legalName" TEXT NOT NULL,
    "registrationNumber" TEXT NOT NULL,
    "businessAddress" TEXT NOT NULL,
    "contactName" TEXT NOT NULL,
    "contactEmail" TEXT NOT NULL,
    "contactPhone" TEXT NOT NULL,
    "authorizedRepresentative" BOOLEAN NOT NULL DEFAULT true,
    "registeredByUserId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "company_profiles_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "company_profiles_registeredByUserId_fkey" FOREIGN KEY ("registeredByUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_companies" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "companyEmail" TEXT,
    "companyCode" TEXT,
    "registrationStatus" TEXT NOT NULL DEFAULT 'pending_verification',
    "programStatus" TEXT NOT NULL DEFAULT 'pending_activation',
    "isProgramActive" BOOLEAN NOT NULL DEFAULT true,
    "registeredByUserId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "companies_registeredByUserId_fkey" FOREIGN KEY ("registeredByUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_companies" ("companyCode", "createdAt", "id", "isProgramActive", "name", "updatedAt") SELECT "companyCode", "createdAt", "id", "isProgramActive", "name", "updatedAt" FROM "companies";
DROP TABLE "companies";
ALTER TABLE "new_companies" RENAME TO "companies";
CREATE UNIQUE INDEX "companies_companyEmail_key" ON "companies"("companyEmail");
CREATE UNIQUE INDEX "companies_companyCode_key" ON "companies"("companyCode");
CREATE INDEX "companies_registeredByUserId_idx" ON "companies"("registeredByUserId");
CREATE INDEX "companies_registrationStatus_idx" ON "companies"("registrationStatus");
CREATE INDEX "companies_programStatus_idx" ON "companies"("programStatus");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "company_profiles_companyId_key" ON "company_profiles"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "company_profiles_contactEmail_key" ON "company_profiles"("contactEmail");

-- CreateIndex
CREATE INDEX "company_profiles_registeredByUserId_idx" ON "company_profiles"("registeredByUserId");

-- CreateIndex
CREATE INDEX "company_profiles_registrationNumber_idx" ON "company_profiles"("registrationNumber");
