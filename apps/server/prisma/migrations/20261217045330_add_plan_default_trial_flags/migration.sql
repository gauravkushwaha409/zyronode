-- DropIndex
DROP INDEX "organizations_planId_idx";

-- AlterTable
ALTER TABLE "plans" ADD COLUMN     "isDefault" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isTrial" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "plans_isDefault_idx" ON "plans"("isDefault");

-- CreateIndex
CREATE INDEX "plans_isTrial_idx" ON "plans"("isTrial");
