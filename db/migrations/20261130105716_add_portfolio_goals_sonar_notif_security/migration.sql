-- AlterTable
ALTER TABLE "user_sessions" ADD COLUMN "ipAddress" TEXT;
ALTER TABLE "user_sessions" ADD COLUMN "revokeReason" TEXT;
ALTER TABLE "user_sessions" ADD COLUMN "userAgent" TEXT;

-- CreateTable
CREATE TABLE "investment_transactions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "referenceCode" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "instructionId" TEXT,
    "instructionVersion" INTEGER,
    "employeeProfileId" TEXT,
    "companyId" TEXT,
    "hrisSyncRunId" TEXT,
    "partnerId" TEXT,
    "productId" TEXT,
    "productNameSnapshot" TEXT,
    "transactionSource" TEXT NOT NULL,
    "instructionStatusSnapshot" TEXT,
    "payrollStatus" TEXT NOT NULL DEFAULT 'NOT_APPLICABLE',
    "partnerTransactionStatus" TEXT NOT NULL DEFAULT 'UNCONFIRMED',
    "isPartnerConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "currency" TEXT NOT NULL DEFAULT 'IDR',
    "requestedAmount" DECIMAL,
    "confirmedAmount" DECIMAL,
    "unitCount" DECIMAL,
    "navPerUnit" DECIMAL,
    "periodYearMonth" TEXT,
    "scheduledDate" DATETIME,
    "payrollProcessedAt" DATETIME,
    "transactionDate" DATETIME,
    "settledAt" DATETIME,
    "externalTransactionRef" TEXT,
    "rawPartnerStatus" TEXT,
    "rawResponseCode" TEXT,
    "statusSource" TEXT NOT NULL DEFAULT 'INTERNAL_ORCA',
    "sourceUpdatedAt" DATETIME,
    "lastReceivedAt" DATETIME,
    "statusSummary" TEXT,
    "followUpGuidance" TEXT,
    "idempotencyKey" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "investment_transactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "investment_transactions_instructionId_fkey" FOREIGN KEY ("instructionId") REFERENCES "investment_instructions" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "investment_transactions_employeeProfileId_fkey" FOREIGN KEY ("employeeProfileId") REFERENCES "employee_profiles" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "investment_transactions_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "investment_transactions_hrisSyncRunId_fkey" FOREIGN KEY ("hrisSyncRunId") REFERENCES "hris_payroll_sync_runs" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "investment_transactions_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "investment_partners" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "investment_transactions_productId_fkey" FOREIGN KEY ("productId") REFERENCES "investment_products" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "investment_transaction_events" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "transactionId" TEXT,
    "partnerId" TEXT,
    "eventSource" TEXT NOT NULL,
    "stageType" TEXT NOT NULL,
    "externalEventId" TEXT,
    "externalReference" TEXT,
    "rawStatus" TEXT,
    "normalizedStatus" TEXT NOT NULL,
    "responseCode" TEXT,
    "safeMessage" TEXT,
    "followUpGuidance" TEXT,
    "ingestionStatus" TEXT NOT NULL DEFAULT 'APPLIED',
    "sanitizedPayloadJson" TEXT,
    "sourceUpdatedAt" DATETIME,
    "receivedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "investment_transaction_events_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "investment_transactions" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "investment_transaction_events_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "investment_partners" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "partner_account_links" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "externalInvestorIdRef" TEXT NOT NULL,
    "maskedAccountLabel" TEXT,
    "linkStatus" TEXT NOT NULL DEFAULT 'ACTIVE',
    "accessScopeGranted" BOOLEAN NOT NULL DEFAULT true,
    "verifiedAt" DATETIME,
    "revokedAt" DATETIME,
    "lastSyncStatus" TEXT NOT NULL DEFAULT 'NEVER_SYNCED',
    "lastSyncAttemptAt" DATETIME,
    "lastSyncErrorCode" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "partner_account_links_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "partner_account_links_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "investment_partners" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "portfolio_summary_snapshots" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "partnerAccountLinkId" TEXT NOT NULL,
    "externalSnapshotRef" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'IDR',
    "totalMarketValue" DECIMAL,
    "totalInvestedCost" DECIMAL,
    "unrealizedGainLoss" DECIMAL,
    "unrealizedGainLossBps" INTEGER,
    "totalUnits" DECIMAL,
    "compositionJson" TEXT,
    "availabilityStatus" TEXT NOT NULL DEFAULT 'AVAILABLE',
    "sourceAsOf" DATETIME,
    "receivedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "freshUntil" DATETIME,
    "isLatest" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "portfolio_summary_snapshots_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "portfolio_summary_snapshots_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "investment_partners" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "portfolio_summary_snapshots_partnerAccountLinkId_fkey" FOREIGN KEY ("partnerAccountLinkId") REFERENCES "partner_account_links" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "portfolio_holding_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "snapshotId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT,
    "externalProductCode" TEXT,
    "productNameFromSource" TEXT NOT NULL,
    "assetCategoryFromSource" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'IDR',
    "units" DECIMAL,
    "navPerUnit" DECIMAL,
    "navDate" DATETIME,
    "marketValue" DECIMAL,
    "investedCost" DECIMAL,
    "allocationBps" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "portfolio_holding_items_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "portfolio_summary_snapshots" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "portfolio_holding_items_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "portfolio_holding_items_productId_fkey" FOREIGN KEY ("productId") REFERENCES "investment_products" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "financial_goals" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'IDR',
    "targetAmount" DECIMAL NOT NULL,
    "manualCurrentAmount" DECIMAL,
    "targetDate" DATETIME NOT NULL,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "deletedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "financial_goals_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "sonar_contents" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "bodyContent" TEXT NOT NULL,
    "contentType" TEXT NOT NULL DEFAULT 'ARTICLE',
    "category" TEXT,
    "sourceName" TEXT,
    "sourceUrl" TEXT,
    "publishedAt" DATETIME,
    "effectiveUntil" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "targetAudience" TEXT NOT NULL DEFAULT 'ALL_INVESTORS',
    "relatedProductId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "sonar_contents_relatedProductId_fkey" FOREIGN KEY ("relatedProductId") REFERENCES "investment_products" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "sonar_reminder_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "contentId" TEXT NOT NULL,
    "notificationId" TEXT,
    "triggerContext" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DELIVERED_TO_INBOX',
    "idempotencyKey" TEXT,
    "shownAt" DATETIME,
    "readAt" DATETIME,
    "dismissedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "sonar_reminder_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "sonar_reminder_logs_contentId_fkey" FOREIGN KEY ("contentId") REFERENCES "sonar_contents" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "sonar_reminder_logs_notificationId_fkey" FOREIGN KEY ("notificationId") REFERENCES "user_notifications" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "company_wellness_aggregate_snapshots" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "periodType" TEXT NOT NULL DEFAULT 'MONTHLY',
    "periodKey" TEXT NOT NULL,
    "periodStart" DATETIME NOT NULL,
    "periodEnd" DATETIME NOT NULL,
    "privacyMinCohortThreshold" INTEGER NOT NULL,
    "meetsPrivacyThreshold" BOOLEAN NOT NULL DEFAULT false,
    "eligibleEmployeeCount" INTEGER NOT NULL,
    "consentedParticipantCount" INTEGER,
    "activeInstructionParticipantCount" INTEGER,
    "participationRateBps" INTEGER,
    "suppressedCohortCount" INTEGER NOT NULL DEFAULT 0,
    "cohortMetricsJson" TEXT,
    "availabilityStatus" TEXT NOT NULL DEFAULT 'AVAILABLE',
    "sourceDataAsOf" DATETIME NOT NULL,
    "computedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isLatest" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "company_wellness_aggregate_snapshots_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "user_notifications" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "companyId" TEXT,
    "targetRole" TEXT,
    "sourceFeature" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "sourceEntityType" TEXT,
    "sourceEntityId" TEXT,
    "classification" TEXT NOT NULL DEFAULT 'ESSENTIAL',
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "externalSafeBody" TEXT,
    "actionPath" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "readAt" DATETIME,
    "archivedAt" DATETIME,
    "idempotencyKey" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "user_notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "user_notifications_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "notification_delivery_attempts" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "notificationId" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "attemptNumber" INTEGER NOT NULL DEFAULT 1,
    "isSanitized" BOOLEAN NOT NULL DEFAULT true,
    "providerMessageRef" TEXT,
    "safeErrorCode" TEXT,
    "safeErrorSummary" TEXT,
    "sentAt" DATETIME,
    "nextRetryAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "notification_delivery_attempts_notificationId_fkey" FOREIGN KEY ("notificationId") REFERENCES "user_notifications" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "user_privacy_security_settings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "sonarRemindersEnabled" BOOLEAN NOT NULL DEFAULT true,
    "nonEssentialInAppEnabled" BOOLEAN NOT NULL DEFAULT true,
    "nonEssentialEmailEnabled" BOOLEAN NOT NULL DEFAULT false,
    "nonEssentialPushEnabled" BOOLEAN NOT NULL DEFAULT false,
    "maskBalancesByDefault" BOOLEAN NOT NULL DEFAULT false,
    "securityLoginAlertEnabled" BOOLEAN NOT NULL DEFAULT true,
    "recordSessionMetadata" BOOLEAN NOT NULL DEFAULT true,
    "lastPasswordChangedAt" DATETIME,
    "updatedByIp" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "user_privacy_security_settings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_audit_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "actorUserId" TEXT,
    "subjectUserId" TEXT,
    "companyId" TEXT,
    "actorRole" TEXT,
    "eventCategory" TEXT NOT NULL DEFAULT 'GENERAL',
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "outcome" TEXT NOT NULL DEFAULT 'SUCCESS',
    "severity" TEXT NOT NULL DEFAULT 'INFO',
    "denialReason" TEXT,
    "visibilityScope" TEXT NOT NULL DEFAULT 'USER_AND_ADMIN',
    "isSanitized" BOOLEAN NOT NULL DEFAULT true,
    "metadataJson" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_logs_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "audit_logs_subjectUserId_fkey" FOREIGN KEY ("subjectUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "audit_logs_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_audit_logs" ("action", "actorUserId", "companyId", "createdAt", "entityId", "entityType", "id", "ipAddress", "metadataJson", "userAgent") SELECT "action", "actorUserId", "companyId", "createdAt", "entityId", "entityType", "id", "ipAddress", "metadataJson", "userAgent" FROM "audit_logs";
DROP TABLE "audit_logs";
ALTER TABLE "new_audit_logs" RENAME TO "audit_logs";
CREATE INDEX "audit_logs_companyId_createdAt_idx" ON "audit_logs"("companyId", "createdAt");
CREATE INDEX "audit_logs_actorUserId_createdAt_idx" ON "audit_logs"("actorUserId", "createdAt");
CREATE INDEX "audit_logs_subjectUserId_createdAt_idx" ON "audit_logs"("subjectUserId", "createdAt");
CREATE INDEX "audit_logs_outcome_createdAt_idx" ON "audit_logs"("outcome", "createdAt");
CREATE INDEX "audit_logs_eventCategory_createdAt_idx" ON "audit_logs"("eventCategory", "createdAt");
CREATE INDEX "audit_logs_entityType_entityId_idx" ON "audit_logs"("entityType", "entityId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "investment_transactions_referenceCode_key" ON "investment_transactions"("referenceCode");

-- CreateIndex
CREATE UNIQUE INDEX "investment_transactions_idempotencyKey_key" ON "investment_transactions"("idempotencyKey");

-- CreateIndex
CREATE INDEX "investment_transactions_userId_createdAt_idx" ON "investment_transactions"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "investment_transactions_instructionId_periodYearMonth_idx" ON "investment_transactions"("instructionId", "periodYearMonth");

-- CreateIndex
CREATE INDEX "investment_transactions_companyId_payrollStatus_idx" ON "investment_transactions"("companyId", "payrollStatus");

-- CreateIndex
CREATE INDEX "investment_transactions_partnerTransactionStatus_idx" ON "investment_transactions"("partnerTransactionStatus");

-- CreateIndex
CREATE INDEX "investment_transactions_scheduledDate_idx" ON "investment_transactions"("scheduledDate");

-- CreateIndex
CREATE UNIQUE INDEX "investment_transactions_partnerId_externalTransactionRef_key" ON "investment_transactions"("partnerId", "externalTransactionRef");

-- CreateIndex
CREATE INDEX "investment_transaction_events_transactionId_sourceUpdatedAt_idx" ON "investment_transaction_events"("transactionId", "sourceUpdatedAt");

-- CreateIndex
CREATE INDEX "investment_transaction_events_transactionId_receivedAt_idx" ON "investment_transaction_events"("transactionId", "receivedAt");

-- CreateIndex
CREATE INDEX "investment_transaction_events_ingestionStatus_receivedAt_idx" ON "investment_transaction_events"("ingestionStatus", "receivedAt");

-- CreateIndex
CREATE INDEX "investment_transaction_events_partnerId_externalReference_idx" ON "investment_transaction_events"("partnerId", "externalReference");

-- CreateIndex
CREATE UNIQUE INDEX "investment_transaction_events_eventSource_externalEventId_key" ON "investment_transaction_events"("eventSource", "externalEventId");

-- CreateIndex
CREATE INDEX "partner_account_links_userId_linkStatus_idx" ON "partner_account_links"("userId", "linkStatus");

-- CreateIndex
CREATE UNIQUE INDEX "partner_account_links_userId_partnerId_key" ON "partner_account_links"("userId", "partnerId");

-- CreateIndex
CREATE UNIQUE INDEX "partner_account_links_partnerId_externalInvestorIdRef_key" ON "partner_account_links"("partnerId", "externalInvestorIdRef");

-- CreateIndex
CREATE INDEX "portfolio_summary_snapshots_userId_isLatest_idx" ON "portfolio_summary_snapshots"("userId", "isLatest");

-- CreateIndex
CREATE INDEX "portfolio_summary_snapshots_partnerAccountLinkId_isLatest_idx" ON "portfolio_summary_snapshots"("partnerAccountLinkId", "isLatest");

-- CreateIndex
CREATE INDEX "portfolio_summary_snapshots_userId_partnerId_receivedAt_idx" ON "portfolio_summary_snapshots"("userId", "partnerId", "receivedAt");

-- CreateIndex
CREATE INDEX "portfolio_holding_items_snapshotId_idx" ON "portfolio_holding_items"("snapshotId");

-- CreateIndex
CREATE INDEX "portfolio_holding_items_userId_idx" ON "portfolio_holding_items"("userId");

-- CreateIndex
CREATE INDEX "portfolio_holding_items_productId_idx" ON "portfolio_holding_items"("productId");

-- CreateIndex
CREATE INDEX "financial_goals_userId_status_idx" ON "financial_goals"("userId", "status");

-- CreateIndex
CREATE INDEX "financial_goals_userId_targetDate_idx" ON "financial_goals"("userId", "targetDate");

-- CreateIndex
CREATE UNIQUE INDEX "sonar_contents_slug_key" ON "sonar_contents"("slug");

-- CreateIndex
CREATE INDEX "sonar_contents_status_targetAudience_publishedAt_idx" ON "sonar_contents"("status", "targetAudience", "publishedAt");

-- CreateIndex
CREATE INDEX "sonar_contents_contentType_status_idx" ON "sonar_contents"("contentType", "status");

-- CreateIndex
CREATE INDEX "sonar_contents_relatedProductId_idx" ON "sonar_contents"("relatedProductId");

-- CreateIndex
CREATE UNIQUE INDEX "sonar_reminder_logs_notificationId_key" ON "sonar_reminder_logs"("notificationId");

-- CreateIndex
CREATE UNIQUE INDEX "sonar_reminder_logs_idempotencyKey_key" ON "sonar_reminder_logs"("idempotencyKey");

-- CreateIndex
CREATE INDEX "sonar_reminder_logs_userId_createdAt_idx" ON "sonar_reminder_logs"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "sonar_reminder_logs_contentId_status_idx" ON "sonar_reminder_logs"("contentId", "status");

-- CreateIndex
CREATE INDEX "company_wellness_aggregate_snapshots_companyId_isLatest_idx" ON "company_wellness_aggregate_snapshots"("companyId", "isLatest");

-- CreateIndex
CREATE INDEX "company_wellness_aggregate_snapshots_companyId_periodType_periodKey_idx" ON "company_wellness_aggregate_snapshots"("companyId", "periodType", "periodKey");

-- CreateIndex
CREATE UNIQUE INDEX "user_notifications_idempotencyKey_key" ON "user_notifications"("idempotencyKey");

-- CreateIndex
CREATE INDEX "user_notifications_userId_isRead_createdAt_idx" ON "user_notifications"("userId", "isRead", "createdAt");

-- CreateIndex
CREATE INDEX "user_notifications_userId_classification_createdAt_idx" ON "user_notifications"("userId", "classification", "createdAt");

-- CreateIndex
CREATE INDEX "user_notifications_companyId_createdAt_idx" ON "user_notifications"("companyId", "createdAt");

-- CreateIndex
CREATE INDEX "notification_delivery_attempts_notificationId_channel_idx" ON "notification_delivery_attempts"("notificationId", "channel");

-- CreateIndex
CREATE INDEX "notification_delivery_attempts_status_nextRetryAt_idx" ON "notification_delivery_attempts"("status", "nextRetryAt");

-- CreateIndex
CREATE UNIQUE INDEX "user_privacy_security_settings_userId_key" ON "user_privacy_security_settings"("userId");
