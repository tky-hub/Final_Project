import { CategoryFilter } from '@/features/home/CategoryFilter';
import { HomeFilterProvider } from '@/features/home/HomeFilterProvider';
import { SearchBar } from '@/features/home/SearchBar';
import { fetchCategories } from '@/lib/api/categories';
import { fetchMapPins } from '@/lib/api/map-pins';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/categories', () => ({ fetchCategories: vi.fn() }));
vi.mock('@/lib/api/map-pins', () => ({ fetchMapPins: vi.fn() }));

const categories = [{ id: 'category-1', name: '神社・寺院', sortOrder: 10 }];

function renderFilters() {
  return render(
    <HomeFilterProvider>
      <SearchBar />
      <CategoryFilter />
    </HomeFilterProvider>,
  );
}

describe('HomeFilterProvider', () => {
  beforeEach(() => {
    vi.mocked(fetchCategories).mockResolvedValue(categories);
    vi.mocked(fetchMapPins).mockResolvedValue([]);
  });

  it('実API由来のカテゴリを表示し、カテゴリIDと整形済みキーワードで検索する', async () => {
    const user = userEvent.setup();
    renderFilters();

    expect(await screen.findByRole('button', { name: '神社・寺院' })).toBeInTheDocument();
    await waitFor(() => expect(fetchMapPins).toHaveBeenCalledWith());

    await user.type(screen.getByRole('textbox'), '  高尾山  ');
    await user.click(screen.getByRole('button', { name: '検索' }));
    await waitFor(() =>
      expect(fetchMapPins).toHaveBeenCalledWith({ keyword: '高尾山', category: undefined }),
    );

    await user.click(screen.getByRole('button', { name: '神社・寺院' }));
    await waitFor(() =>
      expect(fetchMapPins).toHaveBeenCalledWith({
        keyword: '高尾山',
        category: 'category-1',
      }),
    );
  });

  it('静岡県検索では山を含むピンAPIの結果を利用する', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchMapPins).mockResolvedValue([
      {
        id: 'mountain-fuji',
        kind: 'mountain',
        mountainId: 'mountain-fuji',
        name: '富士山',
        prefecture: '山梨県 静岡県',
        elevation: 3776,
        lat: 35.360738,
        lng: 138.727373,
        siteId: null,
        siteIds: [],
        thumbnailUrl: null,
        isSeed: true,
        authorId: null,
      },
    ]);
    renderFilters();

    await user.type(screen.getByRole('textbox'), '静岡県');
    await user.click(screen.getByRole('button', { name: '検索' }));

    await waitFor(() =>
      expect(fetchMapPins).toHaveBeenLastCalledWith({ keyword: '静岡県', category: undefined }),
    );
    expect(screen.queryByText('該当する山・聖地が見つかりません。')).not.toBeInTheDocument();
  });

  it('カテゴリAPIが失敗した場合は固定カテゴリへ戻さずエラーを表示する', async () => {
    vi.mocked(fetchCategories).mockRejectedValue(new Error('network error'));
    renderFilters();

    expect(await screen.findByRole('alert')).toHaveTextContent('カテゴリーの取得に失敗しました。');
    expect(screen.queryByRole('button', { name: '神社・寺院' })).not.toBeInTheDocument();
  });
});
