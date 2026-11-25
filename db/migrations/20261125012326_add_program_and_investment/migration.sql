-- CreateTable
CREATE TABLE "company_integration_accesses" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "permissionScope" TEXT NOT NULL DEFAULT 'hris_sandbox_manage',
    "status" TEXT NOT NULL DEFAULT 'active',
    "grantedByUserId" TEXT,
    "grantedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedByUserId" TEXT,
    "revokedAt" DATETIME,
    "revokeReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "company_integration_accesses_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "company_integration_accesses_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "company_integration_accesses_grantedByUserId_fkey" FOREIGN KEY ("grantedByUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "company_integration_accesses_revokedByUserId_fkey" FOREIGN KEY ("revokedByUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "hris_payroll_integrations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "providerName" TEXT NOT NULL,
    "environment" TEXT NOT NULL DEFAULT 'sandbox',
    "endpointUrl" TEXT NOT NULL,
    "authMethod" TEXT NOT NULL,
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

-- CreateTable
CREATE TABLE "hris_payroll_sync_runs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "integrationId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "triggeredByUserId" TEXT,
    "runType" TEXT NOT NULL,
    "environment" TEXT NOT NULL DEFAULT 'sandbox',
    "status" TEXT NOT NULL,
    "isSimulatedData" BOOLEAN NOT NULL DEFAULT true,
    "recordsReceived" INTEGER NOT NULL DEFAULT 0,
    "recordsAccepted" INTEGER NOT NULL DEFAULT 0,
    "recordsRejected" INTEGER NOT NULL DEFAULT 0,
    "safeErrorCode" TEXT,
    "sanitizedSummary" TEXT,
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "hris_payroll_sync_runs_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "hris_payroll_integrations" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "hris_payroll_sync_runs_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "hris_payroll_sync_runs_triggeredByUserId_fkey" FOREIGN KEY ("triggeredByUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "investment_partners" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "licenseAuthority" TEXT,
    "licenseNumber" TEXT,
    "verificationStatus" TEXT NOT NULL DEFAULT 'pending',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "verifiedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "investment_products" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "partnerId" TEXT NOT NULL,
    "productCode" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "isMvpEligible" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'inactive',
    "summary" TEXT,
    "riskLevel" TEXT,
    "riskDisclosure" TEXT,
    "managementFeeText" TEXT,
    "managementFeeBps" INTEGER,
    "otherFeeText" TEXT,
    "minimumInvestmentIdr" INTEGER,
    "custodianBank" TEXT,
    "prospectusUrl" TEXT,
    "sourceSyncStatus" TEXT NOT NULL DEFAULT 'up_to_date',
    "sourceUpdatedAt" DATETIME,
    "lastSyncAttemptAt" DATETIME,
    "lastSyncErrorCode" TEXT,
    "availableForEmployee" BOOLEAN NOT NULL DEFAULT true,
    "availableForIndividual" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "investment_products_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "investment_partners" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "investment_program_terms" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT,
    "productId" TEXT,
    "version" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summaryText" TEXT NOT NULL,
    "fullContent" TEXT NOT NULL,
    "riskDisclosureText" TEXT NOT NULL,
    "payrollProcessorName" TEXT NOT NULL,
    "investmentProcessorName" TEXT NOT NULL,
    "defaultContributionType" TEXT NOT NULL DEFAULT 'fixed_amount',
    "defaultAmountIdr" INTEGER,
    "defaultPercentageBps" INTEGER,
    "defaultFrequency" TEXT NOT NULL DEFAULT 'monthly',
    "status" TEXT NOT NULL DEFAULT 'active',
    "effectiveFrom" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effectiveUntil" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "investment_program_terms_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "investment_program_terms_productId_fkey" FOREIGN KEY ("productId") REFERENCES "investment_products" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "investment_program_consents" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "employeeProfileId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "programTermId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "termsVersion" TEXT NOT NULL,
    "idempotencyKey" TEXT,
    "contributionType" TEXT NOT NULL,
    "contributionAmountIdr" INTEGER,
    "contributionPercentageBps" INTEGER,
    "frequency" TEXT NOT NULL,
    "productNameSnapshot" TEXT NOT NULL,
    "payrollProcessorSnapshot" TEXT NOT NULL,
    "investmentProcessorSnapshot" TEXT NOT NULL,
    "choiceSummaryJson" TEXT NOT NULL,
    "explicitAffirmation" BOOLEAN NOT NULL DEFAULT true,
    "consentedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" DATETIME,
    "revokedAt" DATETIME,
    "revokeReason" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "investment_program_consents_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "investment_program_consents_employeeProfileId_fkey" FOREIGN KEY ("employeeProfileId") REFERENCES "employee_profiles" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "investment_program_consents_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "investment_program_consents_productId_fkey" FOREIGN KEY ("productId") REFERENCES "investment_products" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "investment_program_consents_programTermId_fkey" FOREIGN KEY ("programTermId") REFERENCES "investment_program_terms" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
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
    "hrisSandboxApprovalStatus" TEXT NOT NULL DEFAULT 'pending',
    "hrisSandboxApprovedAt" DATETIME,
    "registeredByUserId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "companies_registeredByUserId_fkey" FOREIGN KEY ("registeredByUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_companies" ("companyCode", "companyEmail", "createdAt", "id", "isProgramActive", "name", "programStatus", "registeredByUserId", "registrationStatus", "updatedAt") SELECT "companyCode", "companyEmail", "createdAt", "id", "isProgramActive", "name", "programStatus", "registeredByUserId", "registrationStatus", "updatedAt" FROM "companies";
DROP TABLE "companies";
ALTER TABLE "new_companies" RENAME TO "companies";
CREATE UNIQUE INDEX "companies_companyEmail_key" ON "companies"("companyEmail");
CREATE UNIQUE INDEX "companies_companyCode_key" ON "companies"("companyCode");
CREATE INDEX "companies_registeredByUserId_idx" ON "companies"("registeredByUserId");
CREATE INDEX "companies_registrationStatus_idx" ON "companies"("registrationStatus");
CREATE INDEX "companies_programStatus_idx" ON "companies"("programStatus");
CREATE INDEX "companies_hrisSandboxApprovalStatus_idx" ON "companies"("hrisSandboxApprovalStatus");
CREATE TABLE "new_company_invitations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "createdByUserId" TEXT,
    "codeHash" TEXT NOT NULL,
    "codeSnippet" TEXT,
    "maxUses" INTEGER NOT NULL DEFAULT 100,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'active',
    "deliveryStatus" TEXT NOT NULL DEFAULT 'not_sent',
    "deliveryError" TEXT,
    "lastSentAt" DATETIME,
    "expiresAt" DATETIME,
    "revokedAt" DATETIME,
    "revokedByUserId" TEXT,
    "revokeReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "company_invitations_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "company_invitations_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "company_invitations_revokedByUserId_fkey" FOREIGN KEY ("revokedByUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_company_invitations" ("codeHash", "codeSnippet", "companyId", "createdAt", "expiresAt", "id", "maxUses", "status", "updatedAt", "usedCount") SELECT "codeHash", "codeSnippet", "companyId", "createdAt", "expiresAt", "id", "maxUses", "status", "updatedAt", "usedCount" FROM "company_invitations";
DROP TABLE "company_invitations";
ALTER TABLE "new_company_invitations" RENAME TO "company_invitations";
CREATE UNIQUE INDEX "company_invitations_codeHash_key" ON "company_invitations"("codeHash");
CREATE INDEX "company_invitations_companyId_idx" ON "company_invitations"("companyId");
CREATE INDEX "company_invitations_companyId_status_idx" ON "company_invitations"("companyId", "status");
CREATE INDEX "company_invitations_status_idx" ON "company_invitations"("status");
CREATE INDEX "company_invitations_expiresAt_idx" ON "company_invitations"("expiresAt");
CREATE TABLE "new_employee_profiles" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "invitationId" TEXT,
    "employeeNumber" TEXT,
    "department" TEXT,
    "jobPosition" TEXT,
    "verificationMethod" TEXT NOT NULL,
    "membershipStatus" TEXT NOT NULL DEFAULT 'active',
    "verifiedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "employee_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "employee_profiles_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "employee_profiles_invitationId_fkey" FOREIGN KEY ("invitationId") REFERENCES "company_invitations" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_employee_profiles" ("companyId", "createdAt", "department", "employeeNumber", "id", "jobPosition", "membershipStatus", "updatedAt", "userId", "verificationMethod", "verifiedAt") SELECT "companyId", "createdAt", "department", "employeeNumber", "id", "jobPosition", "membershipStatus", "updatedAt", "userId", "verificationMethod", "verifiedAt" FROM "employee_profiles";
DROP TABLE "employee_profiles";
ALTER TABLE "new_employee_profiles" RENAME TO "employee_profiles";
CREATE UNIQUE INDEX "employee_profiles_userId_key" ON "employee_profiles"("userId");
CREATE INDEX "employee_profiles_companyId_idx" ON "employee_profiles"("companyId");
CREATE INDEX "employee_profiles_invitationId_idx" ON "employee_profiles"("invitationId");
CREATE INDEX "employee_profiles_membershipStatus_idx" ON "employee_profiles"("membershipStatus");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "company_integration_accesses_companyId_status_idx" ON "company_integration_accesses"("companyId", "status");

-- CreateIndex
CREATE INDEX "company_integration_accesses_userId_status_idx" ON "company_integration_accesses"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "company_integration_accesses_companyId_userId_key" ON "company_integration_accesses"("companyId", "userId");

-- CreateIndex
CREATE INDEX "hris_payroll_integrations_companyId_status_idx" ON "hris_payroll_integrations"("companyId", "status");

-- CreateIndex
CREATE INDEX "hris_payroll_integrations_companyId_environment_idx" ON "hris_payroll_integrations"("companyId", "environment");

-- CreateIndex
CREATE UNIQUE INDEX "hris_payroll_integrations_companyId_name_key" ON "hris_payroll_integrations"("companyId", "name");

-- CreateIndex
CREATE INDEX "hris_payroll_sync_runs_integrationId_startedAt_idx" ON "hris_payroll_sync_runs"("integrationId", "startedAt");

-- CreateIndex
CREATE INDEX "hris_payroll_sync_runs_companyId_startedAt_idx" ON "hris_payroll_sync_runs"("companyId", "startedAt");

-- CreateIndex
CREATE INDEX "hris_payroll_sync_runs_status_idx" ON "hris_payroll_sync_runs"("status");

-- CreateIndex
CREATE UNIQUE INDEX "investment_partners_code_key" ON "investment_partners"("code");

-- CreateIndex
CREATE INDEX "investment_partners_verificationStatus_isActive_idx" ON "investment_partners"("verificationStatus", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "investment_products_productCode_key" ON "investment_products"("productCode");

-- CreateIndex
CREATE UNIQUE INDEX "investment_products_slug_key" ON "investment_products"("slug");

-- CreateIndex
CREATE INDEX "investment_products_partnerId_idx" ON "investment_products"("partnerId");

-- CreateIndex
CREATE INDEX "investment_products_category_isMvpEligible_status_idx" ON "investment_products"("category", "isMvpEligible", "status");

-- CreateIndex
CREATE INDEX "investment_products_sourceSyncStatus_idx" ON "investment_products"("sourceSyncStatus");

-- CreateIndex
CREATE INDEX "investment_program_terms_companyId_status_idx" ON "investment_program_terms"("companyId", "status");

-- CreateIndex
CREATE INDEX "investment_program_terms_productId_idx" ON "investment_program_terms"("productId");

-- CreateIndex
CREATE INDEX "investment_program_terms_status_effectiveFrom_idx" ON "investment_program_terms"("status", "effectiveFrom");

-- CreateIndex
CREATE UNIQUE INDEX "investment_program_consents_idempotencyKey_key" ON "investment_program_consents"("idempotencyKey");

-- CreateIndex
CREATE INDEX "investment_program_consents_userId_status_idx" ON "investment_program_consents"("userId", "status");

-- CreateIndex
CREATE INDEX "investment_program_consents_companyId_userId_status_idx" ON "investment_program_consents"("companyId", "userId", "status");

-- CreateIndex
CREATE INDEX "investment_program_consents_employeeProfileId_status_idx" ON "investment_program_consents"("employeeProfileId", "status");

-- CreateIndex
CREATE INDEX "investment_program_consents_productId_idx" ON "investment_program_consents"("productId");

-- CreateIndex
CREATE INDEX "investment_program_consents_programTermId_idx" ON "investment_program_consents"("programTermId");

-- CreateIndex
CREATE INDEX "investment_program_consents_consentedAt_idx" ON "investment_program_consents"("consentedAt");
