import { mypageFetch } from '@/lib/api/mypage-client';
import type { MemoriesQuery, MemoriesResponse, MemoriesSummary } from '@/types/memory';

export function fetchMemories({
  yearMonth,
  sort,
  page,
  limit = 20,
}: MemoriesQuery): Promise<MemoriesResponse> {
  const query = new URLSearchParams({
    sort,
    page: String(page),
    limit: String(limit),
  });

  if (yearMonth) {
    query.set('yearMonth', yearMonth);
  }

  return mypageFetch(`/api/mypage/memories?${query}`);
}

export function fetchMemoriesSummary(): Promise<MemoriesSummary> {
  return mypageFetch('/api/mypage/memories/summary');
}

export function deleteMemory(postId: string): Promise<void> {
  return mypageFetch(`/api/posts/${encodeURIComponent(postId)}`, {
    method: 'DELETE',
  });
}
