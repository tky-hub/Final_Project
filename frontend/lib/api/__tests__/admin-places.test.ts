import { adminPlacesApi, AdminPlacesApiError } from '@/lib/api/admin-places';
import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => vi.unstubAllGlobals());

it('検索語とCookieを付けて管理APIを呼ぶ', async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValue(
      new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } }),
    );
  vi.stubGlobal('fetch', fetchMock);
  await adminPlacesApi.findMountains(' 高尾山 ');
  expect(fetchMock).toHaveBeenCalledWith(
    'http://localhost:3001/api/admin/mountains?keyword=%E9%AB%98%E5%B0%BE%E5%B1%B1',
    expect.objectContaining({ credentials: 'include', cache: 'no-store' }),
  );
});

it('管理APIの共通エラー形式を保持する', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { code: 'FORBIDDEN', message: '管理者権限が必要です', details: [] },
        }),
        { status: 403, headers: { 'content-type': 'application/json' } },
      ),
    ),
  );
  await expect(adminPlacesApi.findMountains()).rejects.toEqual(
    expect.objectContaining<Partial<AdminPlacesApiError>>({
      status: 403,
      code: 'FORBIDDEN',
      message: '管理者権限が必要です',
    }),
  );
});
