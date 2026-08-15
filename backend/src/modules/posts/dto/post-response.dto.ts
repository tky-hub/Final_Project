/** POST /api/posts のレスポンス。 */
export class PostResponseDto {
  postId!: string;
  siteId!: string | null;
  mountainId!: string | null;
}
