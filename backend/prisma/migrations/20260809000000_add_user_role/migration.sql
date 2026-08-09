-- Existing rows are backfilled with the default when this NOT NULL column is added.
ALTER TABLE "user"
ADD COLUMN "role" TEXT NOT NULL DEFAULT 'user';

-- Defense in depth for writes that bypass the application.
ALTER TABLE "user"
ADD CONSTRAINT "user_role_check" CHECK ("role" IN ('user', 'admin'));
