import { fetchCategories } from '@/lib/api/categories';
import { fetchSacredPlaces } from '@/lib/api/sacred-places';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('public data API client', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('カテゴリを固定値ではなくGET /api/categoriesから取得する', async () => {
    const categories = [
      { id: '10000000-0000-4000-8000-000000000001', name: '神社・寺院', sortOrder: 10 },
    ];
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => categories });
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchCategories()).resolves.toEqual(categories);
    expect(fetchMock).toHaveBeenCalledWith('/api/categories', { cache: 'no-store' });
  });

  it('DB由来のカテゴリIDとキーワードを聖地検索へ渡す', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
    vi.stubGlobal('fetch', fetchMock);

    await fetchSacredPlaces({
      category: '10000000-0000-4000-8000-000000000001',
      keyword: '高尾山',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/sacred-places?category=10000000-0000-4000-8000-000000000001&keyword=%E9%AB%98%E5%B0%BE%E5%B1%B1',
      { cache: 'no-store' },
    );
  });
});
