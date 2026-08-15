import { fetchAnnouncements } from '@/lib/api/announcements';
import { fetchCategories } from '@/lib/api/categories';
import {
  fetchSacredPlaceDetail,
  fetchSacredPlaceSummary,
  fetchSacredPlaces,
} from '@/lib/api/sacred-places';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('public data API client', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('お知らせをバックエンドAPIから取得する', async () => {
    const announcements = [{ id: 'announcement-1', title: 'お知らせ' }];
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => announcements });
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchAnnouncements()).resolves.toEqual(announcements);
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/announcements', {
      credentials: 'include',
      cache: 'no-store',
      signal: undefined,
    });
  });

  it('カテゴリを固定値ではなくGET /api/categoriesから取得する', async () => {
    const categories = [
      { id: '10000000-0000-4000-8000-000000000001', name: '神社・寺院', sortOrder: 10 },
    ];
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => categories });
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchCategories()).resolves.toEqual(categories);
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/categories', {
      credentials: 'include',
      cache: 'no-store',
    });
  });

  it('DB由来のカテゴリIDとキーワードを聖地検索へ渡す', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
    vi.stubGlobal('fetch', fetchMock);

    await fetchSacredPlaces({
      category: '10000000-0000-4000-8000-000000000001',
      keyword: '高尾山',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3001/api/sacred-places?category=10000000-0000-4000-8000-000000000001&keyword=%E9%AB%98%E5%B0%BE%E5%B1%B1',
      { credentials: 'include', cache: 'no-store' },
    );
  });

  it('モーダル用サマリーをバックエンドAPIから取得する', async () => {
    const summary = { id: 'site/1', name: '高尾山' };
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => summary });
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchSacredPlaceSummary('site/1')).resolves.toBe(summary);
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/sacred-places/site%2F1', {
      credentials: 'include',
      cache: 'no-store',
    });
  });

  it('詳細画面用データをバックエンドAPIから取得し、nullレスポンスはエラーにする', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ id: 'site-1' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => null });
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchSacredPlaceDetail('site-1')).resolves.toEqual({ id: 'site-1' });
    await expect(fetchSacredPlaceDetail('missing')).rejects.toThrow(
      '聖地情報が見つかりませんでした。',
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'http://localhost:3001/api/sacred-places/site-1/detail',
      { credentials: 'include', cache: 'no-store' },
    );
  });
});
