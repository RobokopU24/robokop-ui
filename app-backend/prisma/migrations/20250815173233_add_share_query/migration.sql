-- CreateTable
CREATE TABLE "ShareQuery" (
    "id" TEXT NOT NULL,
    "query" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL DEFAULT now() + interval '1 week',

    CONSTRAINT "ShareQuery_pkey" PRIMARY KEY ("id")
);
