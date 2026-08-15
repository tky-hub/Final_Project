/**
 * GET /api/posts の一覧に含まれる、投稿1件分のレスポンス項目。
 */
export class PostSummaryDto {
  id!: string;
  userId!: string;
  siteId!: string | null;
  mountainId!: string | null;
  photoUrl!: string | null;
  caption!: string | null;
  postedAt!: Date;
}
