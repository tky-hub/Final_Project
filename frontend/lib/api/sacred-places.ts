// frontend/lib/api/sacred-places.ts
import type { SacredPlace, SacredPlaceSummary } from '@/types/sacred-place';
import type { SacredPlaceDetail } from '@/types/sacred-place-detail';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

type FetchSacredPlacesParams = {
  category?: string;
  keyword?: string;
};

export async function fetchSacredPlaces(
  params: FetchSacredPlacesParams = {},
): Promise<SacredPlace[]> {
  const query = new URLSearchParams();
  if (params.category) query.set('category', params.category);
  if (params.keyword) query.set('keyword', params.keyword);

  const queryString = query.toString();
  const url = `${API_BASE_URL}/api/sacred-places${queryString ? `?${queryString}` : ''}`;

  const res = await fetch(url, { credentials: 'include', cache: 'no-store' });
  if (!res.ok) {
    throw new Error('聖地情報の取得に失敗しました。');
  }
  return res.json();
}

/**
 * GET /api/sacred-places/:id
 * 聖地情報プレビュー（モーダル）用のサマリー情報を取得する。
 */
export async function fetchSacredPlaceSummary(id: string): Promise<SacredPlaceSummary> {
  const res = await fetch(`${API_BASE_URL}/api/sacred-places/${encodeURIComponent(id)}`, {
    credentials: 'include',
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error('聖地情報の取得に失敗しました。');
  }
  const place = (await res.json()) as SacredPlaceSummary | null;
  if (!place) {
    throw new Error('聖地情報が見つかりませんでした。');
  }
  return place;
}

/**
 * GET /api/sacred-places/:id/detail
 * 聖地情報詳細ページ用のデータを取得する（天気・紹介文・持ち物リスト等をまとめて返す想定）。
 */
export async function fetchSacredPlaceDetail(id: string): Promise<SacredPlaceDetail> {
  const res = await fetch(`${API_BASE_URL}/api/sacred-places/${encodeURIComponent(id)}/detail`, {
    credentials: 'include',
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error('聖地情報の詳細取得に失敗しました。');
  }
  const detail = (await res.json()) as SacredPlaceDetail | null;
  if (!detail) {
    throw new Error('聖地情報が見つかりませんでした。');
  }
  return detail;
}
