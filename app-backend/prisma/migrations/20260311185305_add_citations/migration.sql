-- AlterTable
ALTER TABLE "ShareQuery" ALTER COLUMN "expiresAt" SET DEFAULT now() + interval '1 week';

-- CreateTable
CREATE TABLE "citations" (
    "id" TEXT NOT NULL,
    "paper_id" TEXT NOT NULL,
    "external_ids" JSONB,
    "url" TEXT,
    "title" TEXT NOT NULL,
    "venue" TEXT,
    "year" INTEGER,
    "authors" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "citations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "citation_cache" (
    "id" SERIAL NOT NULL,
    "source" TEXT NOT NULL,
    "last_cached_at" TIMESTAMP(3) NOT NULL,
    "record_count" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "citation_cache_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "citations_paper_id_key" ON "citations"("paper_id");

-- CreateIndex
CREATE INDEX "citations_year_idx" ON "citations"("year");

-- CreateIndex
CREATE INDEX "citations_venue_idx" ON "citations"("venue");

-- CreateIndex
CREATE UNIQUE INDEX "citation_cache_source_key" ON "citation_cache"("source");
