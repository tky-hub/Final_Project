ALTER TABLE "mountains"
  ADD COLUMN "aliases" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "source_url" VARCHAR(2048),
  ADD COLUMN "verified_at" TIMESTAMP(3),
  ADD COLUMN "is_published" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "sacred_sites"
  ADD COLUMN "name_kana" VARCHAR(150),
  ADD COLUMN "aliases" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "source_url" VARCHAR(2048),
  ADD COLUMN "verified_at" TIMESTAMP(3),
  ADD COLUMN "is_published" BOOLEAN NOT NULL DEFAULT true;

-- 既存の山は、すでに管理している検索属性の出典・確認日を候補マスタへ引き継ぐ。
UPDATE "mountains" AS "m"
SET
  "source_url" = "msa"."source_url",
  "verified_at" = "msa"."verified_at"
FROM "mountain_search_attributes" AS "msa"
WHERE "msa"."mountain_id" = "m"."id";

ALTER TABLE "posts" ADD COLUMN "mountain_id" TEXT;
ALTER TABLE "posts" ALTER COLUMN "site_id" DROP NOT NULL;

CREATE TABLE "place_registration_requests" (
  "id" TEXT NOT NULL,
  "requester_user_id" TEXT NOT NULL,
  "place_type" VARCHAR(20) NOT NULL,
  "name" VARCHAR(150) NOT NULL,
  "prefecture" VARCHAR(20) NOT NULL,
  "reference_url" VARCHAR(2048),
  "note" VARCHAR(1000),
  "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
  "reviewer_user_id" TEXT,
  "reviewed_at" TIMESTAMP(3),
  "rejection_reason" VARCHAR(500),
  "approved_mountain_id" TEXT,
  "approved_site_id" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "place_registration_requests_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "place_registration_requests_place_type_check" CHECK ("place_type" IN ('mountain', 'sacred_site')),
  CONSTRAINT "place_registration_requests_status_check" CHECK ("status" IN ('pending', 'approved', 'rejected'))
);

CREATE INDEX "posts_mountain_id_idx" ON "posts"("mountain_id");
CREATE INDEX "place_registration_requests_requester_user_id_created_at_idx" ON "place_registration_requests"("requester_user_id", "created_at" DESC);
CREATE INDEX "place_registration_requests_status_created_at_idx" ON "place_registration_requests"("status", "created_at");

ALTER TABLE "posts" ADD CONSTRAINT "posts_mountain_id_fkey" FOREIGN KEY ("mountain_id") REFERENCES "mountains"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "posts" ADD CONSTRAINT "posts_exactly_one_place_check" CHECK (("site_id" IS NOT NULL) <> ("mountain_id" IS NOT NULL));
ALTER TABLE "place_registration_requests" ADD CONSTRAINT "place_registration_requests_requester_user_id_fkey" FOREIGN KEY ("requester_user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "place_registration_requests" ADD CONSTRAINT "place_registration_requests_reviewer_user_id_fkey" FOREIGN KEY ("reviewer_user_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "place_registration_requests" ADD CONSTRAINT "place_registration_requests_approved_mountain_id_fkey" FOREIGN KEY ("approved_mountain_id") REFERENCES "mountains"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "place_registration_requests" ADD CONSTRAINT "place_registration_requests_approved_site_id_fkey" FOREIGN KEY ("approved_site_id") REFERENCES "sacred_sites"("id") ON DELETE SET NULL ON UPDATE CASCADE;
