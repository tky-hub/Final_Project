/**
 * POST /api/posts のレスポンス。
 *
 * 【badgeAcquiredについて】
 * バッジ付与ロジック自体は①担当(バッジ図鑑バックエンド)の実装範囲。
 * ④はここでは判定を行わず、常にfalseを返す(①側の実装が完了次第、
 * 実際の判定結果を反映する形に差し替える想定)。
 */
export class PostResponseDto {
  postId!: string;
  siteId!: string;
  badgeAcquired!: boolean;
}
