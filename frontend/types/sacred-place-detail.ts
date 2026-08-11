// frontend/types/sacred-place-detail.ts

/**
 * 天気予報1日分のデータ。
 */
export interface DailyWeather {
  date: string;
  weatherLabel: string;
  weatherIcon: string;
  tempMax: number;
  tempMin: number;
  precipitationProbability: number;
  windSpeed: number;
  windDirection: string;
}

/**
 * あったほうが良い持ち物1件分。
 * mountain_equipment（equipment × required_level）に対応。聖地単位ではなく山単位のマスタデータ。
 */
export interface PackingItem {
  equipmentName: string;
  /** 必要度合い（例: "必須", "推奨", "あると便利"）。表記はバックエンド確定時に合わせる */
  requiredLevel: string;
}

export interface SacredPlaceCategory {
  id: string;
  name: string;
  sortOrder: number;
}

export interface RelatedMountain {
  id: string;
  name: string;
  elevation: number;
  difficulty: string | null;
  recommendedSeason: string | null;
}

export interface SacredPlacePost {
  id: string;
  userId: string;
  nickname: string;
  photoUrl: string | null;
  caption: string | null;
  publishedAt: string;
}

/**
 * GET /api/sacred-places/:id/detail のレスポンス型。
 *
 * 聖地と関連山を分離した構造。山に属さない聖地ではmountainがnullになる。
 */
export interface SacredPlaceDetail {
  id: string;
  name: string;
  prefecture: string;
  /** sacred_sites.description。AI生成済みの紹介文 */
  description: string | null;
  photoUrl: string | null;
  category: SacredPlaceCategory;
  annictWorkId: string | null;
  mountain: RelatedMountain | null;
  /** 紐づく山のmountain_equipmentから取得した、あったほうが良い持ち物 */
  packingList: PackingItem[];
  /** 論理削除されていない投稿（新しい順） */
  posts: SacredPlacePost[];
}
