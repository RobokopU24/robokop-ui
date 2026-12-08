/*
  Warnings:

  - You are about to drop the column `roles` on the `Features` table. All the data in the column will be lost.
  - Added the required column `description` to the `Features` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Features" DROP COLUMN "roles",
ADD COLUMN     "description" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "ShareQuery" ALTER COLUMN "expiresAt" SET DEFAULT now() + interval '1 week';

-- CreateTable
CREATE TABLE "Roles" (
    "id" SERIAL NOT NULL,
    "roleName" TEXT NOT NULL,
    "description" TEXT NOT NULL,

    CONSTRAINT "Roles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Roles_roleName_key" ON "Roles"("roleName");

-- CreateIndex
CREATE INDEX "Roles_roleName_idx" ON "Roles"("roleName");
