ALTER TABLE "plans" ADD COLUMN "serialId" SERIAL NOT NULL;

CREATE UNIQUE INDEX "plans_serialId_key" ON "plans"("serialId");
