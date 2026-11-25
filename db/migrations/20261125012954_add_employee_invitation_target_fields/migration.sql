-- AlterTable
ALTER TABLE "company_invitations" ADD COLUMN "department" TEXT;
ALTER TABLE "company_invitations" ADD COLUMN "employeeNumber" TEXT;
ALTER TABLE "company_invitations" ADD COLUMN "inviteeEmail" TEXT;
ALTER TABLE "company_invitations" ADD COLUMN "inviteeName" TEXT;
ALTER TABLE "company_invitations" ADD COLUMN "jobPosition" TEXT;

-- CreateIndex
CREATE INDEX "company_invitations_companyId_inviteeEmail_status_idx" ON "company_invitations"("companyId", "inviteeEmail", "status");
