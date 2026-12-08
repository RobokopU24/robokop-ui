-- CreateTable
CREATE TABLE "default_prompt_templates" (
    "prompt_type" TEXT NOT NULL,
    "prompt_template" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "default_prompt_templates_pkey" PRIMARY KEY ("prompt_type")
);
