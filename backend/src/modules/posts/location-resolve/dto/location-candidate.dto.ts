/**
 * 座標マッピングAPIが返す「候補地点」1件分の形。
 * 複数候補がある場合はこの配列で返す（AIによる自動確定はしない。
 * 要件定義書11章：「候補地が複数ある場合はユーザーに選択させるUIとし、
 * AIによる自動確定は行わない」という方針に対応）。
 */
export interface LocationCandidateDto {
  /** 正規化された聖地名称（表記ゆれを吸収した後の名称） */
  normalizedName: string;
  /** 緯度（WGS84・decimal degrees。①とのすり合わせ済みの形式） */
  lat: number;
  /** 経度（WGS84・decimal degrees） */
  lng: number;
  /** Google Maps Platformが返す正式住所（候補選択時にユーザーへ見せる補助情報） */
  formattedAddress: string;
}
