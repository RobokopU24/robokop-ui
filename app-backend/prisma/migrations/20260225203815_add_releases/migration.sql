-- AlterTable
ALTER TABLE "ShareQuery" ALTER COLUMN "expiresAt" SET DEFAULT now() + interval '1 week';

-- CreateTable
CREATE TABLE "releases" (
    "id" INTEGER NOT NULL,
    "tag_name" TEXT NOT NULL,
    "node_id" TEXT,
    "name" TEXT,
    "body" TEXT,
    "draft" BOOLEAN NOT NULL DEFAULT false,
    "prerelease" BOOLEAN NOT NULL DEFAULT false,
    "immutable" BOOLEAN,
    "target_commitish" TEXT,
    "html_url" TEXT,
    "url" TEXT,
    "assets_url" TEXT,
    "upload_url" TEXT,
    "tarball_url" TEXT,
    "zipball_url" TEXT,
    "author" JSONB,
    "assets" JSONB,
    "mentions_count" INTEGER,
    "created_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3),
    "published_at" TIMESTAMP(3),

    CONSTRAINT "releases_pkey" PRIMARY KEY ("id")
);
