-- AlterTable
ALTER TABLE "ShareQuery" ALTER COLUMN "expiresAt" SET DEFAULT now() + interval '1 week';
