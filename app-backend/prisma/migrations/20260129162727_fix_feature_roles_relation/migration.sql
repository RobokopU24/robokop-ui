-- AlterTable
ALTER TABLE "ShareQuery" ALTER COLUMN "expiresAt" SET DEFAULT now() + interval '1 week';

-- CreateTable
CREATE TABLE "_FeatureRoles" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_FeatureRoles_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_FeatureRoles_B_index" ON "_FeatureRoles"("B");

-- AddForeignKey
ALTER TABLE "_FeatureRoles" ADD CONSTRAINT "_FeatureRoles_A_fkey" FOREIGN KEY ("A") REFERENCES "Features"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FeatureRoles" ADD CONSTRAINT "_FeatureRoles_B_fkey" FOREIGN KEY ("B") REFERENCES "Roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
