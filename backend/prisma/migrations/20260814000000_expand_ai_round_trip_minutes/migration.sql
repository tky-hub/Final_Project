ALTER TABLE "mountain_search_attributes"
  DROP CONSTRAINT "mountain_search_attributes_round_trip_minutes_check";

ALTER TABLE "mountain_search_attributes"
  ADD CONSTRAINT "mountain_search_attributes_round_trip_minutes_check"
  CHECK ("round_trip_minutes" BETWEEN 1 AND 10080);
