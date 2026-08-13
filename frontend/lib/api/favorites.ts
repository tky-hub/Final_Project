import { mypageFetch } from '@/lib/api/mypage-client';
import type { FavoritesResponse, RelatedSacredPlacesResponse } from '@/types/favorite';

export function fetchFavorites(): Promise<FavoritesResponse> {
  return mypageFetch('/api/favorites');
}

export function addFavorite(mountainId: string): Promise<{ status: 'added' }> {
  return mypageFetch('/api/favorites', {
    method: 'POST',
    body: JSON.stringify({ mountainId }),
  });
}

export function removeFavorite(mountainId: string): Promise<{ status: 'removed' }> {
  return mypageFetch(`/api/favorites/${encodeURIComponent(mountainId)}`, { method: 'DELETE' });
}

export function fetchMountainSacredPlaces(
  mountainId: string,
): Promise<RelatedSacredPlacesResponse> {
  return mypageFetch(`/api/mountains/${encodeURIComponent(mountainId)}/sacred-places`);
}
