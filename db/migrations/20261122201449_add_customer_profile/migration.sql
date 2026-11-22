-- CreateTable
CREATE TABLE "customer_profiles" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "affiliationType" TEXT NOT NULL DEFAULT 'independent',
    "serviceAccessTier" TEXT NOT NULL DEFAULT 'individual_standard',
    "serviceStatus" TEXT NOT NULL DEFAULT 'pending_completion',
    "limitationAcknowledged" BOOLEAN NOT NULL DEFAULT true,
    "limitationAcknowledgedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "customer_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "customer_profiles_userId_key" ON "customer_profiles"("userId");

-- CreateIndex
CREATE INDEX "customer_profiles_serviceStatus_idx" ON "customer_profiles"("serviceStatus");

-- CreateIndex
CREATE INDEX "customer_profiles_serviceAccessTier_idx" ON "customer_profiles"("serviceAccessTier");
