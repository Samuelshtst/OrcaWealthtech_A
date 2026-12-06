-- CreateTable
CREATE TABLE "otp_verifications" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "purpose" TEXT NOT NULL DEFAULT 'REGISTRATION_CONTACT',
    "contactType" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "destinationMasked" TEXT NOT NULL,
    "destinationHash" TEXT NOT NULL,
    "otpHash" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "deliveryStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "providerName" TEXT,
    "providerMessageRef" TEXT,
    "safeErrorCode" TEXT,
    "safeErrorSummary" TEXT,
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 5,
    "resendCount" INTEGER NOT NULL DEFAULT 0,
    "cooldownUntil" DATETIME,
    "expiresAt" DATETIME NOT NULL,
    "sentAt" DATETIME,
    "verifiedAt" DATETIME,
    "invalidatedAt" DATETIME,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "otp_verifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "otp_verification_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "otpVerificationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "providerStatus" TEXT,
    "safeErrorCode" TEXT,
    "safeMessage" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "otp_verification_logs_otpVerificationId_fkey" FOREIGN KEY ("otpVerificationId") REFERENCES "otp_verifications" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "otp_verification_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "kyc_verifications" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "referenceCode" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "partnerId" TEXT,
    "idempotencyKey" TEXT,
    "submissionNumber" INTEGER NOT NULL DEFAULT 1,
    "isLatest" BOOLEAN NOT NULL DEFAULT true,
    "kycProviderCode" TEXT NOT NULL,
    "kycProviderName" TEXT NOT NULL,
    "externalRequestRef" TEXT,
    "consentAccepted" BOOLEAN NOT NULL DEFAULT true,
    "consentVersion" TEXT NOT NULL,
    "consentedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "rawPartnerStatus" TEXT,
    "technicalErrorCode" TEXT,
    "technicalErrorSummary" TEXT,
    "correctionFieldsJson" TEXT,
    "reasonSafe" TEXT,
    "verifiedLegalName" TEXT,
    "maskedIdentityNumber" TEXT,
    "identityNumberHash" TEXT,
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "submittedAt" DATETIME,
    "verifiedAt" DATETIME,
    "expiresAt" DATETIME,
    "sourceUpdatedAt" DATETIME,
    "lastReceivedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "kyc_verifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "kyc_verifications_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "investment_partners" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "kyc_documents" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kycVerificationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "documentType" TEXT NOT NULL,
    "storageRef" TEXT NOT NULL,
    "fileMimeType" TEXT,
    "fileSizeBytes" INTEGER,
    "checksumSha256" TEXT,
    "maskedDocumentNumber" TEXT,
    "verificationStatus" TEXT NOT NULL DEFAULT 'UPLOADED',
    "rejectionReasonSafe" TEXT,
    "retentionExpiresAt" DATETIME,
    "purgedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "kyc_documents_kycVerificationId_fkey" FOREIGN KEY ("kycVerificationId") REFERENCES "kyc_verifications" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "kyc_documents_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "kyc_verification_events" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kycVerificationId" TEXT,
    "eventSource" TEXT NOT NULL,
    "externalEventId" TEXT,
    "externalRequestRef" TEXT,
    "previousStatus" TEXT,
    "newStatus" TEXT NOT NULL,
    "rawPartnerStatus" TEXT,
    "ingestionStatus" TEXT NOT NULL DEFAULT 'APPLIED',
    "safeMessage" TEXT,
    "sanitizedPayloadJson" TEXT,
    "sourceUpdatedAt" DATETIME,
    "receivedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "kyc_verification_events_kycVerificationId_fkey" FOREIGN KEY ("kycVerificationId") REFERENCES "kyc_verifications" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "investor_account_requests" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "referenceCode" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "kycVerificationId" TEXT NOT NULL,
    "partnerAccountLinkId" TEXT,
    "requestType" TEXT NOT NULL,
    "idempotencyKey" TEXT,
    "consentAccepted" BOOLEAN NOT NULL DEFAULT true,
    "consentVersion" TEXT NOT NULL,
    "consentedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "rawPartnerStatus" TEXT,
    "externalRequestRef" TEXT,
    "returnedExternalInvestorRef" TEXT,
    "ownershipValidationStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "safeErrorCode" TEXT,
    "statusReasonSafe" TEXT,
    "submittedAt" DATETIME,
    "completedAt" DATETIME,
    "sourceUpdatedAt" DATETIME,
    "lastReceivedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "investor_account_requests_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "investor_account_requests_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "investment_partners" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "investor_account_requests_kycVerificationId_fkey" FOREIGN KEY ("kycVerificationId") REFERENCES "kyc_verifications" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "investor_account_requests_partnerAccountLinkId_fkey" FOREIGN KEY ("partnerAccountLinkId") REFERENCES "partner_account_links" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "user_bank_accounts" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "activePrimaryUserId" TEXT,
    "kycVerificationId" TEXT,
    "bankCode" TEXT NOT NULL,
    "bankName" TEXT NOT NULL,
    "accountNumberEncrypted" TEXT NOT NULL,
    "accountNumberHash" TEXT NOT NULL,
    "accountNumberMasked" TEXT NOT NULL,
    "accountHolderName" TEXT NOT NULL,
    "verifiedHolderName" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "verificationStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "nameMatchStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "verificationProvider" TEXT,
    "verificationRef" TEXT,
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "rejectionReasonSafe" TEXT,
    "replacedByAccountId" TEXT,
    "verifiedAt" DATETIME,
    "activatedAt" DATETIME,
    "deactivatedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "user_bank_accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "user_bank_accounts_kycVerificationId_fkey" FOREIGN KEY ("kycVerificationId") REFERENCES "kyc_verifications" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "user_bank_accounts_replacedByAccountId_fkey" FOREIGN KEY ("replacedByAccountId") REFERENCES "user_bank_accounts" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "payment_channels" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "channelCategory" TEXT NOT NULL,
    "providerName" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "minAmountIdr" DECIMAL,
    "maxAmountIdr" DECIMAL,
    "expiryMinutes" INTEGER NOT NULL DEFAULT 1440,
    "feeInfoText" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "payment_transactions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "referenceCode" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "paymentChannelId" TEXT NOT NULL,
    "channelCodeSnapshot" TEXT NOT NULL,
    "channelNameSnapshot" TEXT NOT NULL,
    "channelCategorySnapshot" TEXT NOT NULL,
    "providerName" TEXT NOT NULL,
    "externalPaymentRef" TEXT,
    "idempotencyKey" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'IDR',
    "amount" DECIMAL NOT NULL,
    "adminFee" DECIMAL,
    "totalPayableAmount" DECIMAL NOT NULL,
    "paymentDestinationMasked" TEXT,
    "instructionSummaryJson" TEXT,
    "status" TEXT NOT NULL DEFAULT 'INITIATED',
    "rawProviderStatus" TEXT,
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "expiresAt" DATETIME,
    "paidAt" DATETIME,
    "confirmedAt" DATETIME,
    "failedAt" DATETIME,
    "safeErrorCode" TEXT,
    "safeErrorSummary" TEXT,
    "sourceUpdatedAt" DATETIME,
    "lastReceivedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "payment_transactions_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "investment_orders" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "payment_transactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "payment_transactions_paymentChannelId_fkey" FOREIGN KEY ("paymentChannelId") REFERENCES "payment_channels" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "sonar_transaction_reflections" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "transactionContext" TEXT NOT NULL,
    "questionnaireVersion" TEXT NOT NULL DEFAULT 'v1.0',
    "q1Key" TEXT NOT NULL,
    "q1Answer" BOOLEAN NOT NULL,
    "q2Key" TEXT NOT NULL,
    "q2Answer" BOOLEAN NOT NULL,
    "q3Key" TEXT NOT NULL,
    "q3Answer" BOOLEAN NOT NULL,
    "hasNoAnswer" BOOLEAN NOT NULL DEFAULT false,
    "reminderShown" BOOLEAN NOT NULL DEFAULT false,
    "reminderAcknowledged" BOOLEAN NOT NULL DEFAULT false,
    "reminderAcknowledgedAt" DATETIME,
    "questionsSnapshotJson" TEXT NOT NULL,
    "answeredAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "sonar_transaction_reflections_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "investment_orders" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "referenceCode" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "partnerAccountLinkId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "consentId" TEXT,
    "sonarReflectionId" TEXT,
    "payrollSettlementId" TEXT,
    "investmentTransactionId" TEXT,
    "orderSource" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'IDR',
    "orderAmount" DECIMAL NOT NULL,
    "productCodeSnapshot" TEXT NOT NULL,
    "productNameSnapshot" TEXT NOT NULL,
    "productRulesSnapshotJson" TEXT,
    "orderStatus" TEXT NOT NULL DEFAULT 'PENDING_PAYMENT',
    "fundingStatus" TEXT NOT NULL DEFAULT 'UNPAID',
    "partnerProcessingStatus" TEXT NOT NULL DEFAULT 'NOT_SUBMITTED',
    "allocationStatus" TEXT NOT NULL DEFAULT 'NOT_ALLOCATED',
    "externalOrderRef" TEXT,
    "rawPartnerStatus" TEXT,
    "allocatedUnits" DECIMAL,
    "navPerUnit" DECIMAL,
    "navDate" DATETIME,
    "allocatedAmount" DECIMAL,
    "feeAmount" DECIMAL,
    "partnerTransactionDate" DATETIME,
    "partnerAllocationRef" TEXT,
    "portfolioSyncedAt" DATETIME,
    "idempotencyKey" TEXT,
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "safeErrorCode" TEXT,
    "statusReasonSafe" TEXT,
    "submittedToPartnerAt" DATETIME,
    "allocatedAt" DATETIME,
    "sourceUpdatedAt" DATETIME,
    "lastReceivedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "investment_orders_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "investment_orders_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "investment_partners" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "investment_orders_partnerAccountLinkId_fkey" FOREIGN KEY ("partnerAccountLinkId") REFERENCES "partner_account_links" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "investment_orders_productId_fkey" FOREIGN KEY ("productId") REFERENCES "investment_products" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "investment_orders_consentId_fkey" FOREIGN KEY ("consentId") REFERENCES "investment_program_consents" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "investment_orders_sonarReflectionId_fkey" FOREIGN KEY ("sonarReflectionId") REFERENCES "sonar_transaction_reflections" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "investment_orders_payrollSettlementId_fkey" FOREIGN KEY ("payrollSettlementId") REFERENCES "payroll_fund_settlements" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "investment_orders_investmentTransactionId_fkey" FOREIGN KEY ("investmentTransactionId") REFERENCES "investment_transactions" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "redemption_orders" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "referenceCode" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "partnerAccountLinkId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "bankAccountId" TEXT NOT NULL,
    "sonarReflectionId" TEXT NOT NULL,
    "investmentTransactionId" TEXT,
    "redemptionMode" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'IDR',
    "requestedUnits" DECIMAL,
    "requestedAmount" DECIMAL,
    "availableUnitsSnapshot" DECIMAL,
    "indicativeAmountSnapshot" DECIMAL,
    "sourcePositionAsOf" DATETIME,
    "destinationBankCodeSnapshot" TEXT NOT NULL,
    "destinationBankNameSnapshot" TEXT NOT NULL,
    "destinationAccountMaskedSnapshot" TEXT NOT NULL,
    "destinationHolderNameSnapshot" TEXT NOT NULL,
    "destinationAccountHashSnapshot" TEXT NOT NULL,
    "productCodeSnapshot" TEXT NOT NULL,
    "productNameSnapshot" TEXT NOT NULL,
    "redemptionRulesSnapshotJson" TEXT,
    "redemptionStatus" TEXT NOT NULL DEFAULT 'SUBMITTED',
    "payoutStatus" TEXT NOT NULL DEFAULT 'NOT_INITIATED',
    "externalRedemptionRef" TEXT,
    "rawPartnerStatus" TEXT,
    "settledUnits" DECIMAL,
    "navPerUnit" DECIMAL,
    "navDate" DATETIME,
    "grossPayoutAmount" DECIMAL,
    "redemptionFeeAmount" DECIMAL,
    "netPayoutAmount" DECIMAL,
    "partnerPayoutRef" TEXT,
    "portfolioSyncedAt" DATETIME,
    "idempotencyKey" TEXT,
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "safeErrorCode" TEXT,
    "statusReasonSafe" TEXT,
    "submittedAt" DATETIME,
    "settledAt" DATETIME,
    "disbursedAt" DATETIME,
    "sourceUpdatedAt" DATETIME,
    "lastReceivedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "redemption_orders_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "redemption_orders_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "investment_partners" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "redemption_orders_partnerAccountLinkId_fkey" FOREIGN KEY ("partnerAccountLinkId") REFERENCES "partner_account_links" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "redemption_orders_productId_fkey" FOREIGN KEY ("productId") REFERENCES "investment_products" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "redemption_orders_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "user_bank_accounts" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "redemption_orders_sonarReflectionId_fkey" FOREIGN KEY ("sonarReflectionId") REFERENCES "sonar_transaction_reflections" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "redemption_orders_investmentTransactionId_fkey" FOREIGN KEY ("investmentTransactionId") REFERENCES "investment_transactions" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "payroll_cycle_batches" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "referenceCode" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "integrationId" TEXT,
    "hrisSyncRunId" TEXT,
    "triggeredByUserId" TEXT,
    "payrollPeriod" TEXT NOT NULL,
    "scheduledDate" DATETIME NOT NULL,
    "environment" TEXT NOT NULL DEFAULT 'sandbox',
    "isSimulated" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "totalEligibleInstructions" INTEGER NOT NULL DEFAULT 0,
    "confirmedCount" INTEGER NOT NULL DEFAULT 0,
    "failedCount" INTEGER NOT NULL DEFAULT 0,
    "needsReviewCount" INTEGER NOT NULL DEFAULT 0,
    "totalConfirmedAmount" DECIMAL NOT NULL DEFAULT 0,
    "externalBatchRef" TEXT,
    "idempotencyKey" TEXT,
    "startedAt" DATETIME,
    "completedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "payroll_cycle_batches_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "payroll_cycle_batches_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "hris_payroll_integrations" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "payroll_cycle_batches_hrisSyncRunId_fkey" FOREIGN KEY ("hrisSyncRunId") REFERENCES "hris_payroll_sync_runs" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "payroll_cycle_batches_triggeredByUserId_fkey" FOREIGN KEY ("triggeredByUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "payroll_cycle_contributions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "referenceCode" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "employeeProfileId" TEXT NOT NULL,
    "instructionId" TEXT NOT NULL,
    "instructionVersion" INTEGER NOT NULL,
    "payrollPeriod" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'IDR',
    "expectedContributionType" TEXT NOT NULL,
    "expectedAmount" DECIMAL NOT NULL,
    "expectedPercentageBps" INTEGER,
    "deductedAmount" DECIMAL,
    "amountDiscrepancy" DECIMAL,
    "validationStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "contributionStatus" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "externalPayrollItemRef" TEXT,
    "rawSandboxStatus" TEXT,
    "idempotencyKey" TEXT,
    "isSimulated" BOOLEAN NOT NULL DEFAULT true,
    "failureReasonSafe" TEXT,
    "sanitizedSummaryJson" TEXT,
    "processedAt" DATETIME,
    "confirmedAt" DATETIME,
    "sourceUpdatedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "payroll_cycle_contributions_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "payroll_cycle_batches" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "payroll_cycle_contributions_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "payroll_cycle_contributions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "payroll_cycle_contributions_employeeProfileId_fkey" FOREIGN KEY ("employeeProfileId") REFERENCES "employee_profiles" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "payroll_cycle_contributions_instructionId_fkey" FOREIGN KEY ("instructionId") REFERENCES "investment_instructions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "payroll_fund_settlements" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "referenceCode" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "contributionId" TEXT NOT NULL,
    "confirmedContributionId" TEXT,
    "companyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'IDR',
    "expectedAmount" DECIMAL NOT NULL,
    "receivedAmount" DECIMAL,
    "amountDiscrepancy" DECIMAL,
    "disbursementStatus" TEXT NOT NULL DEFAULT 'INITIATED',
    "partnerResponseStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "receiptConfirmationStatus" TEXT NOT NULL DEFAULT 'UNCONFIRMED',
    "externalSettlementRef" TEXT,
    "externalConfirmationEventId" TEXT,
    "rawPartnerStatus" TEXT,
    "idempotencyKey" TEXT,
    "isSimulated" BOOLEAN NOT NULL DEFAULT true,
    "discrepancyReasonSafe" TEXT,
    "failureReasonSafe" TEXT,
    "dispatchedAt" DATETIME,
    "receivedConfirmedAt" DATETIME,
    "forwardedToOrderAt" DATETIME,
    "sourceUpdatedAt" DATETIME,
    "lastReceivedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "payroll_fund_settlements_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "payroll_cycle_batches" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "payroll_fund_settlements_contributionId_fkey" FOREIGN KEY ("contributionId") REFERENCES "payroll_cycle_contributions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "payroll_fund_settlements_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "payroll_fund_settlements_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "payroll_fund_settlements_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "investment_partners" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "failed_transaction_incidents" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ticketCode" TEXT NOT NULL,
    "userId" TEXT,
    "companyId" TEXT,
    "sourceTransactionType" TEXT NOT NULL,
    "paymentTransactionId" TEXT,
    "investmentOrderId" TEXT,
    "payrollContributionId" TEXT,
    "payrollSettlementId" TEXT,
    "redemptionOrderId" TEXT,
    "investmentTransactionId" TEXT,
    "internalReference" TEXT,
    "externalReference" TEXT,
    "providerOrPartnerName" TEXT,
    "failureCategory" TEXT NOT NULL,
    "failureCode" TEXT,
    "failureReasonSafe" TEXT NOT NULL,
    "followUpAction" TEXT,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "assignedToUserId" TEXT,
    "resolvedByUserId" TEXT,
    "resolutionNotes" TEXT,
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "occurredAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "failed_transaction_incidents_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "failed_transaction_incidents_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "failed_transaction_incidents_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "failed_transaction_incidents_resolvedByUserId_fkey" FOREIGN KEY ("resolvedByUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "failed_transaction_incidents_paymentTransactionId_fkey" FOREIGN KEY ("paymentTransactionId") REFERENCES "payment_transactions" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "failed_transaction_incidents_investmentOrderId_fkey" FOREIGN KEY ("investmentOrderId") REFERENCES "investment_orders" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "failed_transaction_incidents_payrollContributionId_fkey" FOREIGN KEY ("payrollContributionId") REFERENCES "payroll_cycle_contributions" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "failed_transaction_incidents_payrollSettlementId_fkey" FOREIGN KEY ("payrollSettlementId") REFERENCES "payroll_fund_settlements" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "failed_transaction_incidents_redemptionOrderId_fkey" FOREIGN KEY ("redemptionOrderId") REFERENCES "redemption_orders" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "failed_transaction_incidents_investmentTransactionId_fkey" FOREIGN KEY ("investmentTransactionId") REFERENCES "investment_transactions" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "transaction_cancellation_refund_requests" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "referenceCode" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "requestedByUserId" TEXT,
    "reviewedByUserId" TEXT,
    "incidentId" TEXT,
    "sourceTransactionType" TEXT NOT NULL,
    "paymentTransactionId" TEXT,
    "investmentOrderId" TEXT,
    "payrollSettlementId" TEXT,
    "redemptionOrderId" TEXT,
    "requestType" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'IDR',
    "requestedAmount" DECIMAL,
    "confirmedRefundAmount" DECIMAL,
    "reasonCategory" TEXT NOT NULL,
    "reasonDetail" TEXT,
    "requestStatus" TEXT NOT NULL DEFAULT 'REQUESTED',
    "providerOutcomeStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "providerOrPartnerName" TEXT,
    "externalRequestRef" TEXT,
    "externalOutcomeRef" TEXT,
    "rawProviderStatus" TEXT,
    "idempotencyKey" TEXT,
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "rejectionReasonSafe" TEXT,
    "submittedAt" DATETIME,
    "completedAt" DATETIME,
    "sourceUpdatedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "transaction_cancellation_refund_requests_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "transaction_cancellation_refund_requests_requestedByUserId_fkey" FOREIGN KEY ("requestedByUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "transaction_cancellation_refund_requests_reviewedByUserId_fkey" FOREIGN KEY ("reviewedByUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "transaction_cancellation_refund_requests_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "failed_transaction_incidents" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "transaction_cancellation_refund_requests_paymentTransactionId_fkey" FOREIGN KEY ("paymentTransactionId") REFERENCES "payment_transactions" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "transaction_cancellation_refund_requests_investmentOrderId_fkey" FOREIGN KEY ("investmentOrderId") REFERENCES "investment_orders" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "transaction_cancellation_refund_requests_payrollSettlementId_fkey" FOREIGN KEY ("payrollSettlementId") REFERENCES "payroll_fund_settlements" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "transaction_cancellation_refund_requests_redemptionOrderId_fkey" FOREIGN KEY ("redemptionOrderId") REFERENCES "redemption_orders" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "reconciliation_batches" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "batchCode" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "partnerId" TEXT,
    "providerName" TEXT NOT NULL,
    "triggerMode" TEXT NOT NULL DEFAULT 'MANUAL',
    "triggeredByUserId" TEXT,
    "periodStart" DATETIME NOT NULL,
    "periodEnd" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RUNNING',
    "reportFileRef" TEXT,
    "reportChecksumSha256" TEXT,
    "totalRecordsChecked" INTEGER NOT NULL DEFAULT 0,
    "matchedCount" INTEGER NOT NULL DEFAULT 0,
    "mismatchCount" INTEGER NOT NULL DEFAULT 0,
    "unmatchedCount" INTEGER NOT NULL DEFAULT 0,
    "needsReviewCount" INTEGER NOT NULL DEFAULT 0,
    "resolvedCount" INTEGER NOT NULL DEFAULT 0,
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "safeErrorCode" TEXT,
    "safeErrorSummary" TEXT,
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "reconciliation_batches_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "investment_partners" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "reconciliation_batches_triggeredByUserId_fkey" FOREIGN KEY ("triggeredByUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "reconciliation_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "batchId" TEXT NOT NULL,
    "incidentId" TEXT,
    "sourceTransactionType" TEXT NOT NULL,
    "paymentTransactionId" TEXT,
    "investmentOrderId" TEXT,
    "payrollSettlementId" TEXT,
    "redemptionOrderId" TEXT,
    "investmentTransactionId" TEXT,
    "internalReference" TEXT,
    "internalAmount" DECIMAL,
    "internalStatus" TEXT,
    "internalTimestamp" DATETIME,
    "externalReference" TEXT,
    "externalAmount" DECIMAL,
    "externalStatus" TEXT,
    "externalTimestamp" DATETIME,
    "externalEventId" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'IDR',
    "amountDifference" DECIMAL,
    "timeDifferenceSeconds" INTEGER,
    "matchStatus" TEXT NOT NULL,
    "discrepancyDetailsJson" TEXT,
    "reviewStatus" TEXT NOT NULL DEFAULT 'NOT_REQUIRED',
    "sourceOfTruthConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "reviewedByUserId" TEXT,
    "reviewedAt" DATETIME,
    "resolutionDecision" TEXT,
    "resolutionNotes" TEXT,
    "historySyncedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "reconciliation_items_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "reconciliation_batches" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "reconciliation_items_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "failed_transaction_incidents" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "reconciliation_items_reviewedByUserId_fkey" FOREIGN KEY ("reviewedByUserId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "reconciliation_items_paymentTransactionId_fkey" FOREIGN KEY ("paymentTransactionId") REFERENCES "payment_transactions" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "reconciliation_items_investmentOrderId_fkey" FOREIGN KEY ("investmentOrderId") REFERENCES "investment_orders" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "reconciliation_items_payrollSettlementId_fkey" FOREIGN KEY ("payrollSettlementId") REFERENCES "payroll_fund_settlements" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "reconciliation_items_redemptionOrderId_fkey" FOREIGN KEY ("redemptionOrderId") REFERENCES "redemption_orders" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "reconciliation_items_investmentTransactionId_fkey" FOREIGN KEY ("investmentTransactionId") REFERENCES "investment_transactions" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_partner_account_links" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "kycVerificationId" TEXT,
    "externalInvestorIdRef" TEXT NOT NULL,
    "maskedAccountLabel" TEXT,
    "linkMode" TEXT NOT NULL DEFAULT 'LINK_EXISTING',
    "sidNumberHash" TEXT,
    "ifuaRef" TEXT,
    "linkStatus" TEXT NOT NULL DEFAULT 'ACTIVE',
    "rawPartnerStatus" TEXT,
    "statusReasonSafe" TEXT,
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "consentVersion" TEXT,
    "consentedAt" DATETIME,
    "accessScopeGranted" BOOLEAN NOT NULL DEFAULT true,
    "verifiedAt" DATETIME,
    "revokedAt" DATETIME,
    "lastSyncStatus" TEXT NOT NULL DEFAULT 'NEVER_SYNCED',
    "lastSyncAttemptAt" DATETIME,
    "lastSyncErrorCode" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "partner_account_links_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "partner_account_links_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "investment_partners" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "partner_account_links_kycVerificationId_fkey" FOREIGN KEY ("kycVerificationId") REFERENCES "kyc_verifications" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_partner_account_links" ("accessScopeGranted", "createdAt", "externalInvestorIdRef", "id", "lastSyncAttemptAt", "lastSyncErrorCode", "lastSyncStatus", "linkStatus", "maskedAccountLabel", "partnerId", "revokedAt", "updatedAt", "userId", "verifiedAt") SELECT "accessScopeGranted", "createdAt", "externalInvestorIdRef", "id", "lastSyncAttemptAt", "lastSyncErrorCode", "lastSyncStatus", "linkStatus", "maskedAccountLabel", "partnerId", "revokedAt", "updatedAt", "userId", "verifiedAt" FROM "partner_account_links";
DROP TABLE "partner_account_links";
ALTER TABLE "new_partner_account_links" RENAME TO "partner_account_links";
CREATE INDEX "partner_account_links_userId_linkStatus_idx" ON "partner_account_links"("userId", "linkStatus");
CREATE INDEX "partner_account_links_kycVerificationId_idx" ON "partner_account_links"("kycVerificationId");
CREATE UNIQUE INDEX "partner_account_links_userId_partnerId_key" ON "partner_account_links"("userId", "partnerId");
CREATE UNIQUE INDEX "partner_account_links_partnerId_externalInvestorIdRef_key" ON "partner_account_links"("partnerId", "externalInvestorIdRef");
CREATE UNIQUE INDEX "partner_account_links_partnerId_sidNumberHash_key" ON "partner_account_links"("partnerId", "sidNumberHash");
CREATE TABLE "new_users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phoneNumber" TEXT NOT NULL,
    "accountType" TEXT NOT NULL,
    "role" TEXT,
    "accountStatus" TEXT NOT NULL DEFAULT 'pending_verification',
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "phoneVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_users" ("accountStatus", "accountType", "createdAt", "email", "emailVerified", "fullName", "id", "passwordHash", "phoneNumber", "role", "updatedAt") SELECT "accountStatus", "accountType", "createdAt", "email", "emailVerified", "fullName", "id", "passwordHash", "phoneNumber", "role", "updatedAt" FROM "users";
DROP TABLE "users";
ALTER TABLE "new_users" RENAME TO "users";
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "users_accountType_idx" ON "users"("accountType");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "otp_verifications_userId_purpose_status_idx" ON "otp_verifications"("userId", "purpose", "status");

-- CreateIndex
CREATE INDEX "otp_verifications_destinationHash_status_idx" ON "otp_verifications"("destinationHash", "status");

-- CreateIndex
CREATE INDEX "otp_verifications_expiresAt_idx" ON "otp_verifications"("expiresAt");

-- CreateIndex
CREATE INDEX "otp_verification_logs_otpVerificationId_createdAt_idx" ON "otp_verification_logs"("otpVerificationId", "createdAt");

-- CreateIndex
CREATE INDEX "otp_verification_logs_userId_createdAt_idx" ON "otp_verification_logs"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "kyc_verifications_referenceCode_key" ON "kyc_verifications"("referenceCode");

-- CreateIndex
CREATE UNIQUE INDEX "kyc_verifications_idempotencyKey_key" ON "kyc_verifications"("idempotencyKey");

-- CreateIndex
CREATE INDEX "kyc_verifications_userId_isLatest_idx" ON "kyc_verifications"("userId", "isLatest");

-- CreateIndex
CREATE INDEX "kyc_verifications_userId_status_idx" ON "kyc_verifications"("userId", "status");

-- CreateIndex
CREATE INDEX "kyc_verifications_partnerId_idx" ON "kyc_verifications"("partnerId");

-- CreateIndex
CREATE UNIQUE INDEX "kyc_verifications_kycProviderCode_externalRequestRef_key" ON "kyc_verifications"("kycProviderCode", "externalRequestRef");

-- CreateIndex
CREATE INDEX "kyc_documents_kycVerificationId_documentType_idx" ON "kyc_documents"("kycVerificationId", "documentType");

-- CreateIndex
CREATE INDEX "kyc_documents_userId_verificationStatus_idx" ON "kyc_documents"("userId", "verificationStatus");

-- CreateIndex
CREATE INDEX "kyc_verification_events_kycVerificationId_receivedAt_idx" ON "kyc_verification_events"("kycVerificationId", "receivedAt");

-- CreateIndex
CREATE INDEX "kyc_verification_events_ingestionStatus_receivedAt_idx" ON "kyc_verification_events"("ingestionStatus", "receivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "kyc_verification_events_eventSource_externalEventId_key" ON "kyc_verification_events"("eventSource", "externalEventId");

-- CreateIndex
CREATE UNIQUE INDEX "investor_account_requests_referenceCode_key" ON "investor_account_requests"("referenceCode");

-- CreateIndex
CREATE UNIQUE INDEX "investor_account_requests_idempotencyKey_key" ON "investor_account_requests"("idempotencyKey");

-- CreateIndex
CREATE INDEX "investor_account_requests_userId_partnerId_status_idx" ON "investor_account_requests"("userId", "partnerId", "status");

-- CreateIndex
CREATE INDEX "investor_account_requests_kycVerificationId_idx" ON "investor_account_requests"("kycVerificationId");

-- CreateIndex
CREATE INDEX "investor_account_requests_partnerAccountLinkId_idx" ON "investor_account_requests"("partnerAccountLinkId");

-- CreateIndex
CREATE UNIQUE INDEX "investor_account_requests_partnerId_externalRequestRef_key" ON "investor_account_requests"("partnerId", "externalRequestRef");

-- CreateIndex
CREATE UNIQUE INDEX "user_bank_accounts_activePrimaryUserId_key" ON "user_bank_accounts"("activePrimaryUserId");

-- CreateIndex
CREATE UNIQUE INDEX "user_bank_accounts_verificationRef_key" ON "user_bank_accounts"("verificationRef");

-- CreateIndex
CREATE INDEX "user_bank_accounts_userId_status_idx" ON "user_bank_accounts"("userId", "status");

-- CreateIndex
CREATE INDEX "user_bank_accounts_userId_isPrimary_idx" ON "user_bank_accounts"("userId", "isPrimary");

-- CreateIndex
CREATE INDEX "user_bank_accounts_kycVerificationId_idx" ON "user_bank_accounts"("kycVerificationId");

-- CreateIndex
CREATE UNIQUE INDEX "payment_channels_code_key" ON "payment_channels"("code");

-- CreateIndex
CREATE INDEX "payment_channels_isActive_channelCategory_displayOrder_idx" ON "payment_channels"("isActive", "channelCategory", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "payment_transactions_referenceCode_key" ON "payment_transactions"("referenceCode");

-- CreateIndex
CREATE UNIQUE INDEX "payment_transactions_externalPaymentRef_key" ON "payment_transactions"("externalPaymentRef");

-- CreateIndex
CREATE UNIQUE INDEX "payment_transactions_idempotencyKey_key" ON "payment_transactions"("idempotencyKey");

-- CreateIndex
CREATE INDEX "payment_transactions_orderId_status_idx" ON "payment_transactions"("orderId", "status");

-- CreateIndex
CREATE INDEX "payment_transactions_userId_createdAt_idx" ON "payment_transactions"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "payment_transactions_status_expiresAt_idx" ON "payment_transactions"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "sonar_transaction_reflections_userId_transactionContext_answeredAt_idx" ON "sonar_transaction_reflections"("userId", "transactionContext", "answeredAt");

-- CreateIndex
CREATE UNIQUE INDEX "investment_orders_referenceCode_key" ON "investment_orders"("referenceCode");

-- CreateIndex
CREATE UNIQUE INDEX "investment_orders_sonarReflectionId_key" ON "investment_orders"("sonarReflectionId");

-- CreateIndex
CREATE UNIQUE INDEX "investment_orders_payrollSettlementId_key" ON "investment_orders"("payrollSettlementId");

-- CreateIndex
CREATE UNIQUE INDEX "investment_orders_investmentTransactionId_key" ON "investment_orders"("investmentTransactionId");

-- CreateIndex
CREATE UNIQUE INDEX "investment_orders_idempotencyKey_key" ON "investment_orders"("idempotencyKey");

-- CreateIndex
CREATE INDEX "investment_orders_userId_createdAt_idx" ON "investment_orders"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "investment_orders_userId_orderStatus_idx" ON "investment_orders"("userId", "orderStatus");

-- CreateIndex
CREATE INDEX "investment_orders_partnerProcessingStatus_idx" ON "investment_orders"("partnerProcessingStatus");

-- CreateIndex
CREATE INDEX "investment_orders_productId_idx" ON "investment_orders"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "investment_orders_partnerId_externalOrderRef_key" ON "investment_orders"("partnerId", "externalOrderRef");

-- CreateIndex
CREATE UNIQUE INDEX "redemption_orders_referenceCode_key" ON "redemption_orders"("referenceCode");

-- CreateIndex
CREATE UNIQUE INDEX "redemption_orders_sonarReflectionId_key" ON "redemption_orders"("sonarReflectionId");

-- CreateIndex
CREATE UNIQUE INDEX "redemption_orders_investmentTransactionId_key" ON "redemption_orders"("investmentTransactionId");

-- CreateIndex
CREATE UNIQUE INDEX "redemption_orders_idempotencyKey_key" ON "redemption_orders"("idempotencyKey");

-- CreateIndex
CREATE INDEX "redemption_orders_userId_createdAt_idx" ON "redemption_orders"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "redemption_orders_userId_redemptionStatus_idx" ON "redemption_orders"("userId", "redemptionStatus");

-- CreateIndex
CREATE INDEX "redemption_orders_bankAccountId_idx" ON "redemption_orders"("bankAccountId");

-- CreateIndex
CREATE INDEX "redemption_orders_productId_idx" ON "redemption_orders"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "redemption_orders_partnerId_externalRedemptionRef_key" ON "redemption_orders"("partnerId", "externalRedemptionRef");

-- CreateIndex
CREATE UNIQUE INDEX "payroll_cycle_batches_referenceCode_key" ON "payroll_cycle_batches"("referenceCode");

-- CreateIndex
CREATE UNIQUE INDEX "payroll_cycle_batches_idempotencyKey_key" ON "payroll_cycle_batches"("idempotencyKey");

-- CreateIndex
CREATE INDEX "payroll_cycle_batches_companyId_payrollPeriod_idx" ON "payroll_cycle_batches"("companyId", "payrollPeriod");

-- CreateIndex
CREATE INDEX "payroll_cycle_batches_status_scheduledDate_idx" ON "payroll_cycle_batches"("status", "scheduledDate");

-- CreateIndex
CREATE UNIQUE INDEX "payroll_cycle_contributions_referenceCode_key" ON "payroll_cycle_contributions"("referenceCode");

-- CreateIndex
CREATE UNIQUE INDEX "payroll_cycle_contributions_idempotencyKey_key" ON "payroll_cycle_contributions"("idempotencyKey");

-- CreateIndex
CREATE INDEX "payroll_cycle_contributions_batchId_contributionStatus_idx" ON "payroll_cycle_contributions"("batchId", "contributionStatus");

-- CreateIndex
CREATE INDEX "payroll_cycle_contributions_companyId_payrollPeriod_idx" ON "payroll_cycle_contributions"("companyId", "payrollPeriod");

-- CreateIndex
CREATE INDEX "payroll_cycle_contributions_userId_payrollPeriod_idx" ON "payroll_cycle_contributions"("userId", "payrollPeriod");

-- CreateIndex
CREATE UNIQUE INDEX "payroll_cycle_contributions_instructionId_payrollPeriod_key" ON "payroll_cycle_contributions"("instructionId", "payrollPeriod");

-- CreateIndex
CREATE UNIQUE INDEX "payroll_fund_settlements_referenceCode_key" ON "payroll_fund_settlements"("referenceCode");

-- CreateIndex
CREATE UNIQUE INDEX "payroll_fund_settlements_confirmedContributionId_key" ON "payroll_fund_settlements"("confirmedContributionId");

-- CreateIndex
CREATE UNIQUE INDEX "payroll_fund_settlements_externalSettlementRef_key" ON "payroll_fund_settlements"("externalSettlementRef");

-- CreateIndex
CREATE UNIQUE INDEX "payroll_fund_settlements_externalConfirmationEventId_key" ON "payroll_fund_settlements"("externalConfirmationEventId");

-- CreateIndex
CREATE UNIQUE INDEX "payroll_fund_settlements_idempotencyKey_key" ON "payroll_fund_settlements"("idempotencyKey");

-- CreateIndex
CREATE INDEX "payroll_fund_settlements_batchId_receiptConfirmationStatus_idx" ON "payroll_fund_settlements"("batchId", "receiptConfirmationStatus");

-- CreateIndex
CREATE INDEX "payroll_fund_settlements_contributionId_idx" ON "payroll_fund_settlements"("contributionId");

-- CreateIndex
CREATE INDEX "payroll_fund_settlements_companyId_disbursementStatus_idx" ON "payroll_fund_settlements"("companyId", "disbursementStatus");

-- CreateIndex
CREATE INDEX "payroll_fund_settlements_userId_createdAt_idx" ON "payroll_fund_settlements"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "failed_transaction_incidents_ticketCode_key" ON "failed_transaction_incidents"("ticketCode");

-- CreateIndex
CREATE INDEX "failed_transaction_incidents_userId_status_occurredAt_idx" ON "failed_transaction_incidents"("userId", "status", "occurredAt");

-- CreateIndex
CREATE INDEX "failed_transaction_incidents_sourceTransactionType_status_idx" ON "failed_transaction_incidents"("sourceTransactionType", "status");

-- CreateIndex
CREATE INDEX "failed_transaction_incidents_internalReference_idx" ON "failed_transaction_incidents"("internalReference");

-- CreateIndex
CREATE INDEX "failed_transaction_incidents_externalReference_idx" ON "failed_transaction_incidents"("externalReference");

-- CreateIndex
CREATE UNIQUE INDEX "transaction_cancellation_refund_requests_referenceCode_key" ON "transaction_cancellation_refund_requests"("referenceCode");

-- CreateIndex
CREATE UNIQUE INDEX "transaction_cancellation_refund_requests_externalRequestRef_key" ON "transaction_cancellation_refund_requests"("externalRequestRef");

-- CreateIndex
CREATE UNIQUE INDEX "transaction_cancellation_refund_requests_externalOutcomeRef_key" ON "transaction_cancellation_refund_requests"("externalOutcomeRef");

-- CreateIndex
CREATE UNIQUE INDEX "transaction_cancellation_refund_requests_idempotencyKey_key" ON "transaction_cancellation_refund_requests"("idempotencyKey");

-- CreateIndex
CREATE INDEX "transaction_cancellation_refund_requests_userId_requestStatus_idx" ON "transaction_cancellation_refund_requests"("userId", "requestStatus");

-- CreateIndex
CREATE INDEX "transaction_cancellation_refund_requests_incidentId_idx" ON "transaction_cancellation_refund_requests"("incidentId");

-- CreateIndex
CREATE INDEX "transaction_cancellation_refund_requests_sourceTransactionType_requestStatus_idx" ON "transaction_cancellation_refund_requests"("sourceTransactionType", "requestStatus");

-- CreateIndex
CREATE UNIQUE INDEX "reconciliation_batches_batchCode_key" ON "reconciliation_batches"("batchCode");

-- CreateIndex
CREATE INDEX "reconciliation_batches_sourceType_periodStart_periodEnd_idx" ON "reconciliation_batches"("sourceType", "periodStart", "periodEnd");

-- CreateIndex
CREATE INDEX "reconciliation_batches_status_startedAt_idx" ON "reconciliation_batches"("status", "startedAt");

-- CreateIndex
CREATE INDEX "reconciliation_items_batchId_matchStatus_idx" ON "reconciliation_items"("batchId", "matchStatus");

-- CreateIndex
CREATE INDEX "reconciliation_items_reviewStatus_createdAt_idx" ON "reconciliation_items"("reviewStatus", "createdAt");

-- CreateIndex
CREATE INDEX "reconciliation_items_internalReference_idx" ON "reconciliation_items"("internalReference");

-- CreateIndex
CREATE INDEX "reconciliation_items_externalReference_idx" ON "reconciliation_items"("externalReference");
