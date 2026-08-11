-- Additive migration: existing mountain and sacred-site rows are not changed.
CREATE TABLE "mountain_search_attributes" (
    "mountain_id" TEXT NOT NULL,
    "round_trip_minutes" INTEGER NOT NULL,
    "day_trip_suitable" BOOLEAN NOT NULL,
    "public_transport_access" VARCHAR(20) NOT NULL,
    "public_transport_notes" VARCHAR(500),
    "source_url" VARCHAR(2048) NOT NULL,
    "verified_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mountain_search_attributes_pkey" PRIMARY KEY ("mountain_id"),
    CONSTRAINT "mountain_search_attributes_round_trip_minutes_check"
        CHECK ("round_trip_minutes" BETWEEN 1 AND 1440),
    CONSTRAINT "mountain_search_attributes_public_transport_access_check"
        CHECK ("public_transport_access" IN ('good', 'limited', 'none'))
);

CREATE TABLE "mountain_tags" (
    "mountain_id" TEXT NOT NULL,
    "tag_code" VARCHAR(50) NOT NULL,
    "source_url" VARCHAR(2048) NOT NULL,
    "verified_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mountain_tags_pkey" PRIMARY KEY ("mountain_id", "tag_code"),
    CONSTRAINT "mountain_tags_tag_code_check"
        CHECK ("tag_code" IN ('autumn_leaves', 'scenic_view'))
);

CREATE INDEX "mountain_search_attributes_day_trip_suitable_public_transport_access_round_trip_minutes_idx"
ON "mountain_search_attributes"("day_trip_suitable", "public_transport_access", "round_trip_minutes");

CREATE INDEX "mountain_tags_tag_code_mountain_id_idx"
ON "mountain_tags"("tag_code", "mountain_id");

ALTER TABLE "mountain_search_attributes"
ADD CONSTRAINT "mountain_search_attributes_mountain_id_fkey"
FOREIGN KEY ("mountain_id") REFERENCES "mountains"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "mountain_tags"
ADD CONSTRAINT "mountain_tags_mountain_id_fkey"
FOREIGN KEY ("mountain_id") REFERENCES "mountains"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
