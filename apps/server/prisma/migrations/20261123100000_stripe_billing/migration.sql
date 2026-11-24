ALTER TABLE "organizations"
  ADD COLUMN "stripeCustomerId" TEXT,
  ADD COLUMN "stripeSubscriptionId" TEXT,
  ADD COLUMN "subscriptionStatus" TEXT,
  ADD COLUMN "subscriptionPeriodEnd" TIMESTAMP(3);

ALTER TABLE "plans"
  ADD COLUMN "stripeMonthlyPriceId" TEXT,
  ADD COLUMN "stripeAnnualPriceId" TEXT;

CREATE UNIQUE INDEX "organizations_stripeCustomerId_key" ON "organizations"("stripeCustomerId");
CREATE UNIQUE INDEX "organizations_stripeSubscriptionId_key" ON "organizations"("stripeSubscriptionId");
