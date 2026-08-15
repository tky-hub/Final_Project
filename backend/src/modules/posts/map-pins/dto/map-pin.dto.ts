/**
 * GET /api/map/pins の1件分のレスポンス項目。
 *
 * 山マスタ由来のピンと、投稿を持つユーザー作成聖地のピンを判別して返す。
 */
export class MapPinDto {
  id!: string;
  kind!: 'mountain' | 'sacred-site';
  mountainId!: string | null;
  name!: string;
  prefecture!: string;
  elevation!: number | null;
  lat!: number;
  lng!: number;
  siteId!: string | null;
  siteIds!: string[];
  thumbnailUrl!: string | null;
  isSeed!: boolean;
  authorId!: string | null;
}
