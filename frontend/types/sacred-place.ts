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
  categoryId: string;
  mountainId: string | null;
  isSeed: boolean;
  authorId: string | null;
};

/**
 * 聖地情報プレビュー（モーダル）用の詳細情報。
 * GET /api/sacred-places/:id に対応する。
 *
 * お気に入り（favorite_mountains）は山単位のため、mountainIdはnull許容で返す。
 */
export type SacredPlaceSummary = {
  id: string;
  name: string;
  prefecture: string;
  photoUrl: string | null;
  description: string | null;
  mountainId: string | null;
  latestPost: { id: string; publishedAt: string } | null;
  isSeed: boolean;
};
