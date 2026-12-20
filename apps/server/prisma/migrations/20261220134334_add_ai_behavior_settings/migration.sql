-- CreateEnum
CREATE TYPE "AiParticipationMode" AS ENUM ('AI_FIRST', 'HUMAN_FIRST', 'OFF');

-- CreateTable
CREATE TABLE "ai_behavior_settings" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "participationMode" "AiParticipationMode" NOT NULL DEFAULT 'AI_FIRST',
    "humanFirstWaitSeconds" INTEGER NOT NULL DEFAULT 30,
    "greetingEnabled" BOOLEAN NOT NULL DEFAULT false,
    "greetingText" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_behavior_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ai_behavior_settings_organizationId_key" ON "ai_behavior_settings"("organizationId");

-- AddForeignKey
ALTER TABLE "ai_behavior_settings" ADD CONSTRAINT "ai_behavior_settings_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
