import { CategoryFilter } from '@/features/home/CategoryFilter';
import { HomeFilterProvider } from '@/features/home/HomeFilterProvider';
import { SearchBar } from '@/features/home/SearchBar';
import { fetchCategories } from '@/lib/api/categories';
import { fetchSacredPlaces } from '@/lib/api/sacred-places';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/categories', () => ({ fetchCategories: vi.fn() }));
vi.mock('@/lib/api/sacred-places', () => ({ fetchSacredPlaces: vi.fn() }));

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
    vi.mocked(fetchSacredPlaces).mockResolvedValue([]);
  });

  it('実API由来のカテゴリを表示し、カテゴリIDと整形済みキーワードで検索する', async () => {
    const user = userEvent.setup();
    renderFilters();

    expect(await screen.findByRole('button', { name: '神社・寺院' })).toBeInTheDocument();
    await waitFor(() => expect(fetchSacredPlaces).toHaveBeenCalledWith({}));

    await user.type(screen.getByRole('textbox'), '  高尾山  ');
    await user.click(screen.getByRole('button', { name: '検索' }));
    await waitFor(() =>
      expect(fetchSacredPlaces).toHaveBeenCalledWith({ keyword: '高尾山', category: undefined }),
    );

    await user.click(screen.getByRole('button', { name: '神社・寺院' }));
    await waitFor(() =>
      expect(fetchSacredPlaces).toHaveBeenCalledWith({
        keyword: '高尾山',
        category: 'category-1',
      }),
    );
  });

  it('カテゴリAPIが失敗した場合は固定カテゴリへ戻さずエラーを表示する', async () => {
    vi.mocked(fetchCategories).mockRejectedValue(new Error('network error'));
    renderFilters();

    expect(await screen.findByRole('alert')).toHaveTextContent('カテゴリーの取得に失敗しました。');
    expect(screen.queryByRole('button', { name: '神社・寺院' })).not.toBeInTheDocument();
  });
});
