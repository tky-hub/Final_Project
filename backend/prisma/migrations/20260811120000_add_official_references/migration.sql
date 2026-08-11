ALTER TABLE "mountain_search_attributes"
  ALTER COLUMN "round_trip_minutes" DROP NOT NULL,
  ALTER COLUMN "day_trip_suitable" DROP NOT NULL,
  ALTER COLUMN "public_transport_access" DROP NOT NULL;

CREATE TABLE "mountain_references" (
  "id" TEXT NOT NULL,
  "mountain_id" TEXT NOT NULL,
  "source_type" VARCHAR(30) NOT NULL,
  "title" VARCHAR(200) NOT NULL,
  "source_url" VARCHAR(2048) NOT NULL,
  "note" VARCHAR(500),
  "verified_at" TIMESTAMP(3) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "mountain_references_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "sacred_site_references" (
  "id" TEXT NOT NULL,
  "site_id" TEXT NOT NULL,
  "source_type" VARCHAR(30) NOT NULL,
  "title" VARCHAR(200) NOT NULL,
  "source_url" VARCHAR(2048) NOT NULL,
  "note" VARCHAR(500),
  "verified_at" TIMESTAMP(3) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "sacred_site_references_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "mountain_references_mountain_id_source_type_source_url_key"
  ON "mountain_references"("mountain_id", "source_type", "source_url");
CREATE INDEX "mountain_references_source_type_mountain_id_idx"
  ON "mountain_references"("source_type", "mountain_id");
CREATE UNIQUE INDEX "sacred_site_references_site_id_source_type_source_url_key"
  ON "sacred_site_references"("site_id", "source_type", "source_url");
CREATE INDEX "sacred_site_references_source_type_site_id_idx"
  ON "sacred_site_references"("source_type", "site_id");

ALTER TABLE "mountain_references" ADD CONSTRAINT "mountain_references_mountain_id_fkey"
  FOREIGN KEY ("mountain_id") REFERENCES "mountains"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "sacred_site_references" ADD CONSTRAINT "sacred_site_references_site_id_fkey"
  FOREIGN KEY ("site_id") REFERENCES "sacred_sites"("id") ON DELETE CASCADE ON UPDATE CASCADE;
