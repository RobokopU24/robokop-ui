-- AlterTable
ALTER TABLE "ShareQuery" ALTER COLUMN "expiresAt" SET DEFAULT now() + interval '1 week';

-- CreateTable
CREATE TABLE "Features" (
    "id" SERIAL NOT NULL,
    "featureId" TEXT NOT NULL,
    "featureName" TEXT NOT NULL,
    "roles" TEXT[],

    CONSTRAINT "Features_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Features_featureId_key" ON "Features"("featureId");

-- CreateIndex
CREATE INDEX "Features_featureId_idx" ON "Features"("featureId");
