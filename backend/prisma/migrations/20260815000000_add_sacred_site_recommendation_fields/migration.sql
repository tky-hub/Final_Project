ALTER TABLE "sacred_sites"
  ADD COLUMN "sacred_site_type" VARCHAR(20),
  ADD COLUMN "work_title" VARCHAR(200);

ALTER TABLE "sacred_sites"
  ADD CONSTRAINT "sacred_sites_sacred_site_type_check"
  CHECK (
    "sacred_site_type" IS NULL
    OR "sacred_site_type" IN ('anime', 'drama', 'shrine', 'temple')
  );

CREATE INDEX "sacred_sites_sacred_site_type_mountain_id_idx"
  ON "sacred_sites"("sacred_site_type", "mountain_id");
CREATE INDEX "sacred_sites_work_title_mountain_id_idx"
  ON "sacred_sites"("work_title", "mountain_id");
