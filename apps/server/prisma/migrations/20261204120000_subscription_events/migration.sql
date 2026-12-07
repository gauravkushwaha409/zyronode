-- CreateTable
CREATE TABLE "subscription_events" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "fromPlanId" TEXT,
    "fromInterval" TEXT,
    "toPlanId" TEXT,
    "toInterval" TEXT,
    "actorId" TEXT,
    "metadata" JSONB,
    "dedupeKey" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "subscription_events_dedupeKey_key" ON "subscription_events"("dedupeKey");

-- CreateIndex
CREATE INDEX "subscription_events_organizationId_created_at_idx" ON "subscription_events"("organizationId", "created_at");

-- AddForeignKey
ALTER TABLE "subscription_events" ADD CONSTRAINT "subscription_events_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
