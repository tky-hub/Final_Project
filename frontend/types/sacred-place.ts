// frontend/types/sacred-place.ts

/**
 * 地図上のピン・検索結果等で使われる聖地の基本情報。
 */
export type SacredPlace = {
  id: string;
  name: string;
  prefecture: string;
  lat: number;
  lng: number;
  thumbnailUrl: string | null;
  isSeed: boolean;
  authorId: string | null;
};

/**
 * 聖地情報プレビュー（モーダル）用の詳細情報。
 * GET /api/sacred-places/:id に対応する。
 *
 * 注意: mountainId を含まない。お気に入り（favorite_mountains）は山単位のため、
 * お気に入りボタン実装（#46）時にAPIレスポンスへのmountainId追加が必要になる。
 */
export type SacredPlaceSummary = {
  id: string;
  name: string;
  prefecture: string;
  photoUrl: string;
  description: string;
  latestPost: { id: string; publishedAt: string } | null;
  isSeed: boolean;
};
