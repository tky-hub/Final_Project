import { fetchMemories } from '@/lib/api/memories';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('memories api', () => {
  afterEach(() => vi.restoreAllMocks());

  it('年月、並び順、ページネーションをクエリへ変換する', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          items: [],
          page: 2,
          limit: 20,
          totalCount: 0,
          hasNext: false,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    await fetchMemories({ yearMonth: '2026-08', sort: 'asc', page: 2 });

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3001/api/mypage/memories?sort=asc&page=2&limit=20&yearMonth=2026-08',
      expect.objectContaining({ credentials: 'include', cache: 'no-store' }),
    );
  });
});
