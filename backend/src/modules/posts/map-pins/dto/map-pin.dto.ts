/**
 * GET /api/map/pins の1件分のレスポンス項目。
 *
 * UI設計書①7-5「地図表示用」のデータ要件に対応。
 * シードデータかどうか(isSeed)は sacred_sites.created_by が
 * NULLかどうかで判定する（created_by IS NULL = 運営登録 = シード）。
 */
export class MapPinDto {
  id!: string;
  name!: string;
  prefecture!: string;
  lat!: number;
  lng!: number;
  isSeed!: boolean;
}
