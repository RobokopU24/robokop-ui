-- CreateTable
CREATE TABLE "drug_disease_pairs" (
    "id" TEXT NOT NULL,
    "drug_name" TEXT NOT NULL,
    "drug_id" TEXT NOT NULL,
    "disease_name" TEXT NOT NULL,
    "disease_id" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "known" BOOLEAN NOT NULL,

    CONSTRAINT "drug_disease_pairs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "drug_disease_pairs_drug_name_idx" ON "drug_disease_pairs"("drug_name");

-- CreateIndex
CREATE INDEX "drug_disease_pairs_drug_id_idx" ON "drug_disease_pairs"("drug_id");

-- CreateIndex
CREATE INDEX "drug_disease_pairs_disease_name_idx" ON "drug_disease_pairs"("disease_name");

-- CreateIndex
CREATE INDEX "drug_disease_pairs_disease_id_idx" ON "drug_disease_pairs"("disease_id");

-- CreateIndex
CREATE INDEX "drug_disease_pairs_score_idx" ON "drug_disease_pairs"("score");
