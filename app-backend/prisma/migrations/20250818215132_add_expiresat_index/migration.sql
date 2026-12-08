-- AlterTable
ALTER TABLE "ShareQuery" ALTER COLUMN "expiresAt" SET DEFAULT now() + interval '1 week';

-- CreateIndex
CREATE INDEX "ShareQuery_expiresAt_idx" ON "ShareQuery"("expiresAt");
