// frontend/lib/api/map-pins.ts
import type { MapPin } from '@/types/map-pin';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

type FetchMapPinsParams = {
  siteId?: string;
  keyword?: string;
  category?: string;
  // bounding box（表示範囲）での絞り込み。地図の拡大・縮小対応時に使用
  boundingBox?: { north: number; south: number; east: number; west: number };
};

export async function fetchMapPins(params: FetchMapPinsParams = {}): Promise<MapPin[]> {
  const query = new URLSearchParams();
  if (params.siteId) query.set('siteId', params.siteId);
  if (params.keyword) query.set('keyword', params.keyword);
  if (params.category) query.set('category', params.category);
  if (params.boundingBox) {
    query.set('neLat', String(params.boundingBox.north));
    query.set('swLat', String(params.boundingBox.south));
    query.set('neLng', String(params.boundingBox.east));
    query.set('swLng', String(params.boundingBox.west));
  }

  const queryString = query.toString();
  const url = `${API_BASE_URL}/api/map/pins${queryString ? `?${queryString}` : ''}`;

  // ゲスト/会員での閲覧可能ピンの出し分けは、認証セッション（Cookie）に基づき
  // バックエンド側で行われる想定。credentials: 'include' でセッションCookieを送信する。
  const res = await fetch(url, { credentials: 'include', cache: 'no-store' });
  if (!res.ok) {
    throw new Error('ピン情報の取得に失敗しました');
  }
  return res.json();
}
