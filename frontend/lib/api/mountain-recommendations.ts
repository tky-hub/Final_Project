import type { MountainRecommendationResponse } from '@/types/mountain-recommendation';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export async function fetchMountainRecommendations(
  query: string,
): Promise<MountainRecommendationResponse> {
  const response = await fetch(`${API_BASE_URL}/api/mountains/recommend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, limit: 5 }),
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error('AI推薦を取得できませんでした。');
  }

  return response.json() as Promise<MountainRecommendationResponse>;
}
