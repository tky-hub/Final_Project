import { fetchMapPins } from '@/lib/api/map-pins';
import { afterEach, describe, expect, it, vi } from 'vitest';

const pin = {
  id: 'site-1',
  name: '高尾山薬王院',
  prefecture: '東京都',
  lat: 35.625,
  lng: 139.244,
  thumbnailUrl: null,
  isSeed: true,
  authorId: null,
};

describe('fetchMapPins', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('バックエンドの公開URLへCookie付きでアクセスする', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([pin]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchMapPins()).resolves.toEqual([pin]);
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/map/pins', {
      credentials: 'include',
      cache: 'no-store',
    });
  });

  it('絞り込み条件をクエリ文字列へ変換する', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('[]', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      fetchMapPins({
        siteId: 'site/1',
        keyword: '静岡県',
        category: 'anime',
        boundingBox: { north: 45, south: 30, east: 146, west: 129 },
      }),
    ).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3001/api/map/pins?siteId=site%2F1&keyword=%E9%9D%99%E5%B2%A1%E7%9C%8C&category=anime&neLat=45&swLat=30&neLng=146&swLng=129',
      { credentials: 'include', cache: 'no-store' },
    );
  });

  it('空配列を正常な結果として返す', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('[]', { status: 200 })));

    await expect(fetchMapPins()).resolves.toEqual([]);
  });

  it('非2xxレスポンスをエラーとして扱う', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 503 })));

    await expect(fetchMapPins()).rejects.toThrow('ピン情報の取得に失敗しました');
  });

  it('通信エラーを呼び出し元へ通知する', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(fetchMapPins()).rejects.toThrow('Failed to fetch');
  });
});
