-- AlterTable
ALTER TABLE "employee_profiles" ADD COLUMN "baseSalaryIdr" INTEGER;
ALTER TABLE "employee_profiles" ADD COLUMN "salarySyncedAt" DATETIME;

-- CreateTable
CREATE TABLE "investment_instructions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "referenceCode" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "employeeProfileId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "consentId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "programTermId" TEXT NOT NULL,
    "contributionType" TEXT NOT NULL,
    "contributionAmountIdr" INTEGER,
    "contributionPercentageBps" INTEGER,
    "scheduleFrequency" TEXT NOT NULL DEFAULT 'MONTHLY',
    "scheduleDayOfMonth" INTEGER NOT NULL DEFAULT 25,
    "cutoffDate" DATETIME NOT NULL,
    "effectiveDate" DATETIME NOT NULL,
    "nextExecutionDate" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "processingStatus" TEXT NOT NULL DEFAULT 'PENDING_PROCESSING',
    "version" INTEGER NOT NULL DEFAULT 1,
    "idempotencyKey" TEXT,
    "productNameSnapshot" TEXT NOT NULL,
    "payrollProcessorSnapshot" TEXT NOT NULL,
    "investmentProcessorSnapshot" TEXT NOT NULL,
    "termsVersionSnapshot" TEXT NOT NULL,
    "configSnapshotJson" TEXT NOT NULL,
    "pausedAt" DATETIME,
    "canceledAt" DATETIME,
    "statusReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "investment_instructions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "investment_instructions_employeeProfileId_fkey" FOREIGN KEY ("employeeProfileId") REFERENCES "employee_profiles" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "investment_instructions_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "investment_instructions_consentId_fkey" FOREIGN KEY ("consentId") REFERENCES "investment_program_consents" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "investment_instructions_productId_fkey" FOREIGN KEY ("productId") REFERENCES "investment_products" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "investment_instructions_programTermId_fkey" FOREIGN KEY ("programTermId") REFERENCES "investment_program_terms" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "investment_instruction_histories" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "instructionId" TEXT NOT NULL,
    "actorUserId" TEXT,
    "companyId" TEXT NOT NULL,
    "changeRequestRef" TEXT NOT NULL,
    "actionType" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "previousStatus" TEXT,
    "newStatus" TEXT NOT NULL,
    "requestStatus" TEXT NOT NULL DEFAULT 'PENDING_CONFIRMATION',
    "previousSnapshotJson" TEXT,
    "newSnapshotJson" TEXT NOT NULL,
    "effectiveDate" DATETIME NOT NULL,
    "cutoffDate" DATETIME,
    "reason" TEXT,
    "idempotencyKey" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "investment_instruction_histories_instructionId_fkey" FOREIGN KEY ("instructionId") REFERENCES "investment_instructions" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "investment_instruction_histories_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "investment_instruction_histories_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_investment_program_terms" (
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
    "allowNominalContribution" BOOLEAN NOT NULL DEFAULT true,
    "allowPercentageContribution" BOOLEAN NOT NULL DEFAULT true,
    "minAmountIdr" INTEGER NOT NULL DEFAULT 100000,
    "maxAmountIdr" INTEGER NOT NULL DEFAULT 2000000,
    "minPercentageBps" INTEGER NOT NULL DEFAULT 100,
    "maxPercentageBps" INTEGER NOT NULL DEFAULT 1000,
    "payrollExecutionDay" INTEGER NOT NULL DEFAULT 25,
    "payrollCutoffLeadDays" INTEGER NOT NULL DEFAULT 5,
    "status" TEXT NOT NULL DEFAULT 'active',
    "effectiveFrom" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effectiveUntil" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "investment_program_terms_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "investment_program_terms_productId_fkey" FOREIGN KEY ("productId") REFERENCES "investment_products" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_investment_program_terms" ("companyId", "createdAt", "defaultAmountIdr", "defaultContributionType", "defaultFrequency", "defaultPercentageBps", "effectiveFrom", "effectiveUntil", "fullContent", "id", "investmentProcessorName", "payrollProcessorName", "productId", "riskDisclosureText", "status", "summaryText", "title", "updatedAt", "version") SELECT "companyId", "createdAt", "defaultAmountIdr", "defaultContributionType", "defaultFrequency", "defaultPercentageBps", "effectiveFrom", "effectiveUntil", "fullContent", "id", "investmentProcessorName", "payrollProcessorName", "productId", "riskDisclosureText", "status", "summaryText", "title", "updatedAt", "version" FROM "investment_program_terms";
DROP TABLE "investment_program_terms";
ALTER TABLE "new_investment_program_terms" RENAME TO "investment_program_terms";
CREATE INDEX "investment_program_terms_companyId_status_idx" ON "investment_program_terms"("companyId", "status");
CREATE INDEX "investment_program_terms_productId_idx" ON "investment_program_terms"("productId");
CREATE INDEX "investment_program_terms_status_effectiveFrom_idx" ON "investment_program_terms"("status", "effectiveFrom");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "investment_instructions_referenceCode_key" ON "investment_instructions"("referenceCode");

-- CreateIndex
CREATE UNIQUE INDEX "investment_instructions_idempotencyKey_key" ON "investment_instructions"("idempotencyKey");

-- CreateIndex
CREATE INDEX "investment_instructions_userId_status_idx" ON "investment_instructions"("userId", "status");

-- CreateIndex
CREATE INDEX "investment_instructions_companyId_userId_status_idx" ON "investment_instructions"("companyId", "userId", "status");

-- CreateIndex
CREATE INDEX "investment_instructions_employeeProfileId_status_idx" ON "investment_instructions"("employeeProfileId", "status");

-- CreateIndex
CREATE INDEX "investment_instructions_consentId_idx" ON "investment_instructions"("consentId");

-- CreateIndex
CREATE INDEX "investment_instructions_productId_idx" ON "investment_instructions"("productId");

-- CreateIndex
CREATE INDEX "investment_instructions_programTermId_idx" ON "investment_instructions"("programTermId");

-- CreateIndex
CREATE INDEX "investment_instructions_effectiveDate_idx" ON "investment_instructions"("effectiveDate");

-- CreateIndex
CREATE UNIQUE INDEX "investment_instruction_histories_changeRequestRef_key" ON "investment_instruction_histories"("changeRequestRef");

-- CreateIndex
CREATE UNIQUE INDEX "investment_instruction_histories_idempotencyKey_key" ON "investment_instruction_histories"("idempotencyKey");

-- CreateIndex
CREATE INDEX "investment_instruction_histories_instructionId_createdAt_idx" ON "investment_instruction_histories"("instructionId", "createdAt");

-- CreateIndex
CREATE INDEX "investment_instruction_histories_actorUserId_createdAt_idx" ON "investment_instruction_histories"("actorUserId", "createdAt");

-- CreateIndex
CREATE INDEX "investment_instruction_histories_companyId_createdAt_idx" ON "investment_instruction_histories"("companyId", "createdAt");

-- CreateIndex
CREATE INDEX "investment_instruction_histories_actionType_requestStatus_idx" ON "investment_instruction_histories"("actionType", "requestStatus");
