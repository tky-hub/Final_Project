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

/**
 * GET /api/sacred-places/:id/detail のレスポンス型。
 *
 * featuredPost（メイン写真・コメントボックス用）は別Issueで扱うため、このIssueのスコープでは含めていない。
 */
export interface SacredPlaceDetail {
  id: string;
  name: string;
  /** sacred_sites.description。AI生成済みの紹介文 */
  description: string;
  /** お気に入り（#46）で使用。モーダル用APIと異なり、詳細ページのレスポンスにはmountainIdが含まれている */
  mountainId: string | null;
  weather: DailyWeather[];
  /** 紐づく山のmountain_equipmentから取得した、あったほうが良い持ち物 */
  packingList: PackingItem[];
  /** コミュニティページ自体への固定リンク。聖地単位の出し分けは無し */
  communityUrl: string;
}
