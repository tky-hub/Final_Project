-- CreateTable
CREATE TABLE "threads" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "mountain_id" TEXT,
    "title" VARCHAR(100) NOT NULL,
    "description" VARCHAR(5000),
    "comment_count" INTEGER NOT NULL DEFAULT 0,
    "status" VARCHAR(20) NOT NULL DEFAULT 'open',
    "last_commented_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "threads_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "threads_comment_count_check" CHECK ("comment_count" >= 0),
    CONSTRAINT "threads_status_check" CHECK ("status" IN ('open', 'closed', 'deleted'))
);

-- CreateTable
CREATE TABLE "comments" (
    "id" TEXT NOT NULL,
    "thread_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "content" VARCHAR(1000) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "comments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reports" (
    "id" TEXT NOT NULL,
    "reporter_user_id" TEXT NOT NULL,
    "target_type" VARCHAR(20) NOT NULL,
    "target_id" TEXT NOT NULL,
    "reason_code" VARCHAR(50) NOT NULL,
    "detail" VARCHAR(1000),
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reports_target_type_check" CHECK ("target_type" IN ('thread', 'comment')),
    CONSTRAINT "reports_reason_code_check" CHECK (
        "reason_code" IN (
            'nuisance',
            'defamation',
            'dangerous_information',
            'personal_information',
            'commercial_solicitation',
            'copyright',
            'other'
        )
    ),
    CONSTRAINT "reports_status_check" CHECK (
        "status" IN ('pending', 'in_review', 'resolved', 'rejected')
    )
);

-- CreateIndex
CREATE INDEX "threads_user_id_idx" ON "threads"("user_id");

-- CreateIndex
CREATE INDEX "threads_status_last_commented_at_idx"
ON "threads"("status", "last_commented_at" DESC);

-- CreateIndex
CREATE INDEX "threads_created_at_idx" ON "threads"("created_at");

-- CreateIndex
CREATE INDEX "threads_mountain_id_status_last_commented_at_idx"
ON "threads"("mountain_id", "status", "last_commented_at" DESC);

-- CreateIndex
CREATE INDEX "comments_thread_id_created_at_idx"
ON "comments"("thread_id", "created_at");

-- CreateIndex
CREATE INDEX "comments_user_id_idx" ON "comments"("user_id");

-- CreateIndex
CREATE INDEX "reports_status_created_at_idx"
ON "reports"("status", "created_at");

-- CreateIndex
CREATE INDEX "reports_reporter_user_id_created_at_idx"
ON "reports"("reporter_user_id", "created_at" DESC);

-- 未対応（pending / in_review）の同一対象への重複通報をDB制約で防止する。
-- 対応完了（resolved / rejected）後の再通報は許可する。
CREATE UNIQUE INDEX "reports_unresolved_unique"
ON "reports"("reporter_user_id", "target_type", "target_id")
WHERE "status" IN ('pending', 'in_review');

-- AddForeignKey
ALTER TABLE "threads"
ADD CONSTRAINT "threads_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "user"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "threads"
ADD CONSTRAINT "threads_mountain_id_fkey"
FOREIGN KEY ("mountain_id") REFERENCES "mountains"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comments"
ADD CONSTRAINT "comments_thread_id_fkey"
FOREIGN KEY ("thread_id") REFERENCES "threads"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comments"
ADD CONSTRAINT "comments_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "user"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports"
ADD CONSTRAINT "reports_reporter_user_id_fkey"
FOREIGN KEY ("reporter_user_id") REFERENCES "user"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
