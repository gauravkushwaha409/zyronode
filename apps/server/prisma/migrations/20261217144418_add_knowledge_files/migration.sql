-- CreateEnum
CREATE TYPE "KnowledgeFileState" AS ENUM ('WAITING_TO_INDEX', 'INDEXING', 'INDEXED', 'COULDNT_READ', 'COULDNT_INDEX', 'EXCLUDED');

-- CreateEnum
CREATE TYPE "KnowledgeFileVisibility" AS ENUM ('PUBLIC', 'INTERNAL');

-- CreateTable
CREATE TABLE "knowledge_files" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "fileType" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "state" "KnowledgeFileState" NOT NULL DEFAULT 'WAITING_TO_INDEX',
    "reason" TEXT,
    "reason_message" TEXT,
    "truncated" BOOLEAN NOT NULL DEFAULT false,
    "text_char_count" INTEGER NOT NULL DEFAULT 0,
    "visibility" "KnowledgeFileVisibility" NOT NULL DEFAULT 'PUBLIC',
    "s3_key" TEXT NOT NULL,
    "extracted_text" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "knowledge_files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "knowledge_files_organizationId_idx" ON "knowledge_files"("organizationId");

-- CreateIndex
CREATE INDEX "knowledge_files_organizationId_state_idx" ON "knowledge_files"("organizationId", "state");

-- AddForeignKey
ALTER TABLE "knowledge_files" ADD CONSTRAINT "knowledge_files_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
