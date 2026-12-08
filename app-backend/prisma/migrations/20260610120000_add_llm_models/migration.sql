-- CreateTable
CREATE TABLE "llm_models" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "model_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "llm_models_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "llm_models_model_id_key" ON "llm_models"("model_id");

-- CreateIndex
CREATE INDEX "llm_models_model_id_idx" ON "llm_models"("model_id");
