-- AlterTable
ALTER TABLE "ShareQuery" ALTER COLUMN "expiresAt" SET DEFAULT now() + interval '1 week';

-- AlterTable
CREATE SEQUENCE releases_id_seq;
ALTER TABLE "releases" ALTER COLUMN "id" SET DEFAULT nextval('releases_id_seq');
ALTER SEQUENCE releases_id_seq OWNED BY "releases"."id";
