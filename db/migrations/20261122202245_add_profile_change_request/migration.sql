-- CreateTable
CREATE TABLE "profile_change_requests" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "fieldName" TEXT NOT NULL,
    "currentValue" TEXT NOT NULL,
    "requestedValue" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending_verification',
    "verificationTokenHash" TEXT,
    "expiresAt" DATETIME,
    "reviewedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "profile_change_requests_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "profile_change_requests_verificationTokenHash_key" ON "profile_change_requests"("verificationTokenHash");

-- CreateIndex
CREATE INDEX "profile_change_requests_userId_fieldName_status_idx" ON "profile_change_requests"("userId", "fieldName", "status");
