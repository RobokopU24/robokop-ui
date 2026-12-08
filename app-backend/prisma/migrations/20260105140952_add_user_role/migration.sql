-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('user', 'premium', 'admin');

-- AlterTable
ALTER TABLE "ShareQuery" ALTER COLUMN "expiresAt" SET DEFAULT now() + interval '1 week';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'user';
