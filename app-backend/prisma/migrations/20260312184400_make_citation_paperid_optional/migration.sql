-- AlterTable
ALTER TABLE "ShareQuery" ALTER COLUMN "expiresAt" SET DEFAULT now() + interval '1 week';

-- AlterTable
ALTER TABLE "citations" ALTER COLUMN "paper_id" DROP NOT NULL;
