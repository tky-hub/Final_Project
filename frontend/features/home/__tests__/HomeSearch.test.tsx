import { useHomeFilter } from '@/features/home/HomeFilterProvider';
import { HomeSearch } from '@/features/home/HomeSearch';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/features/home/HomeFilterProvider', () => ({ useHomeFilter: vi.fn() }));

describe('HomeSearch', () => {
  beforeEach(() => {
    vi.mocked(useHomeFilter).mockReturnValue({
      keyword: '',
      appliedKeyword: '',
      setKeyword: vi.fn(),
      categories: [],
      categoriesErrorMessage: null,
      selectedCategoryId: null,
      selectCategory: vi.fn(),
      places: [],
      isLoading: false,
      errorMessage: null,
      search: vi.fn(),
      highlightedPlaceIds: [],
      highlightPlaces: vi.fn(),
      clearHighlightedPlaces: vi.fn(),
    });
  });

  it('通常検索とAI推薦を切り替え、通常検索へ戻れる', async () => {
    const user = userEvent.setup();
    render(<HomeSearch />);

    expect(screen.getByPlaceholderText('聖地名・都道府県・山名などで検索')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'AIにおすすめを聞く' }));
    expect(screen.getByLabelText('どんな山に行きたいですか？')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '名前・地域で検索' }));
    expect(screen.getByPlaceholderText('聖地名・都道府県・山名などで検索')).toBeInTheDocument();
  });
});
