-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_user_privacy_security_settings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "sonarRemindersEnabled" BOOLEAN NOT NULL DEFAULT true,
    "nonEssentialInAppEnabled" BOOLEAN NOT NULL DEFAULT true,
    "nonEssentialEmailEnabled" BOOLEAN NOT NULL DEFAULT false,
    "nonEssentialPushEnabled" BOOLEAN NOT NULL DEFAULT false,
    "maskBalancesByDefault" BOOLEAN NOT NULL DEFAULT false,
    "securityLoginAlertEnabled" BOOLEAN NOT NULL DEFAULT true,
    "recordSessionMetadata" BOOLEAN NOT NULL DEFAULT true,
    "shareAggregateDataEnabled" BOOLEAN NOT NULL DEFAULT true,
    "lastPasswordChangedAt" DATETIME,
    "updatedByIp" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "user_privacy_security_settings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_user_privacy_security_settings" ("createdAt", "id", "lastPasswordChangedAt", "maskBalancesByDefault", "nonEssentialEmailEnabled", "nonEssentialInAppEnabled", "nonEssentialPushEnabled", "recordSessionMetadata", "securityLoginAlertEnabled", "sonarRemindersEnabled", "updatedAt", "updatedByIp", "userId") SELECT "createdAt", "id", "lastPasswordChangedAt", "maskBalancesByDefault", "nonEssentialEmailEnabled", "nonEssentialInAppEnabled", "nonEssentialPushEnabled", "recordSessionMetadata", "securityLoginAlertEnabled", "sonarRemindersEnabled", "updatedAt", "updatedByIp", "userId" FROM "user_privacy_security_settings";
DROP TABLE "user_privacy_security_settings";
ALTER TABLE "new_user_privacy_security_settings" RENAME TO "user_privacy_security_settings";
CREATE UNIQUE INDEX "user_privacy_security_settings_userId_key" ON "user_privacy_security_settings"("userId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
