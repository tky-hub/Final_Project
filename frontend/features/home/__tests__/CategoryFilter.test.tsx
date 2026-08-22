import { CategoryFilter } from '@/features/home/CategoryFilter';
import { useHomeFilter } from '@/features/home/HomeFilterProvider';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/features/home/HomeFilterProvider', () => ({ useHomeFilter: vi.fn() }));

const selectedCategoryId = 'category-temple';
const selectCategory = vi.fn();

describe('CategoryFilter', () => {
  beforeEach(() => {
    selectCategory.mockReset();
    vi.mocked(useHomeFilter).mockReturnValue({
      keyword: '',
      appliedKeyword: '',
      setKeyword: vi.fn(),
      categories: [
        { id: selectedCategoryId, name: '神社・寺院', sortOrder: 10 },
        { id: 'category-nature', name: '自然・景勝地', sortOrder: 20 },
      ],
      categoriesErrorMessage: null,
      selectedCategoryId,
      selectCategory,
      places: [],
      isLoading: false,
      errorMessage: null,
      search: vi.fn(),
      highlightedPlaceIds: [],
      highlightPlaces: vi.fn(),
      clearHighlightedPlaces: vi.fn(),
    });
  });

  it('地図などカテゴリー領域外を操作しても選択を解除しない', async () => {
    const user = userEvent.setup();
    render(
      <>
        <CategoryFilter />
        <button type="button">地図ピン</button>
      </>,
    );

    await user.click(screen.getByRole('button', { name: '地図ピン' }));

    expect(selectCategory).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: '神社・寺院' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('選択中のカテゴリーを再度押した場合だけ選択を解除する', async () => {
    const user = userEvent.setup();
    render(<CategoryFilter />);

    await user.click(screen.getByRole('button', { name: '神社・寺院' }));

    expect(selectCategory).toHaveBeenCalledWith(null);
  });
});
