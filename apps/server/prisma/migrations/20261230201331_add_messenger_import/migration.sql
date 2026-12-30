-- AlterTable
ALTER TABLE "conversations" ADD COLUMN     "channelConnectionId" TEXT,
ADD COLUMN     "externalId" TEXT;

-- AlterTable
ALTER TABLE "messages" ADD COLUMN     "externalId" TEXT;

-- CreateIndex
CREATE INDEX "conversations_channelConnectionId_idx" ON "conversations"("channelConnectionId");

-- CreateIndex
CREATE UNIQUE INDEX "conversations_organizationId_externalId_key" ON "conversations"("organizationId", "externalId");

-- CreateIndex
CREATE UNIQUE INDEX "messages_conversationId_externalId_key" ON "messages"("conversationId", "externalId");

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_channelConnectionId_fkey" FOREIGN KEY ("channelConnectionId") REFERENCES "channel_connections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

