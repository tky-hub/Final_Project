import { communityApi, CommunityApiError } from '@/lib/api/community';
import { afterEach, describe, expect, it, vi } from 'vitest';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('communityApi', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('検索条件をクエリへ変換し、Cookie付きで一覧を取得する', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        jsonResponse({ items: [], page: 2, limit: 20, totalCount: 0, hasNext: false }),
      );
    vi.stubGlobal('fetch', fetchMock);

    await communityApi.findThreads({ keyword: '高尾山', status: 'open', page: 2, limit: 20 });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining(
        '/api/community/threads?keyword=%E9%AB%98%E5%B0%BE%E5%B1%B1&status=open&page=2&limit=20',
      ),
      expect.objectContaining({ credentials: 'include', cache: 'no-store' }),
    );
  });

  it('統一エラーレスポンスをCommunityApiErrorへ変換する', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse(
          {
            error: { code: 'THREAD_NOT_FOUND', message: 'スレッドが見つかりません', details: [] },
          },
          404,
        ),
      ),
    );

    await expect(communityApi.findThread('missing')).rejects.toMatchObject({
      status: 404,
      code: 'THREAD_NOT_FOUND',
      message: 'スレッドが見つかりません',
    } satisfies Partial<CommunityApiError>);
  });

  it('コメント本文をJSONで送信する', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 'comment-id' }));
    vi.stubGlobal('fetch', fetchMock);

    await communityApi.createComment('thread-id', '参考になりました');

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/community/threads/thread-id/comments'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ content: '参考になりました' }),
      }),
    );
  });

  it('楽観的ロック情報を付けてスレッドを更新する', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 'thread-id' }));
    vi.stubGlobal('fetch', fetchMock);

    await communityApi.updateThread('thread-id', {
      title: '更新後',
      description: null,
      mountainId: null,
      updatedAt: '2026-08-02T00:00:00.000Z',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/community/threads/thread-id'),
      expect.objectContaining({ method: 'PATCH' }),
    );
  });
});
