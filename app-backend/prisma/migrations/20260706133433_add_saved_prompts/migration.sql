-- AlterTable
ALTER TABLE "ShareQuery" ALTER COLUMN "expiresAt" SET DEFAULT now() + interval '1 week';

-- AlterTable
ALTER TABLE "User" ALTER COLUMN "roleId" DROP DEFAULT;
