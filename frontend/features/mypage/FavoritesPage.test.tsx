import { FavoritesPage } from '@/features/mypage/FavoritesPage';
import { fetchFavorites, fetchMountainSacredPlaces, removeFavorite } from '@/lib/api/favorites';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const push = vi.fn();

vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/lib/api/favorites', () => ({
  fetchFavorites: vi.fn(),
  fetchMountainSacredPlaces: vi.fn(),
  removeFavorite: vi.fn(),
}));

describe('FavoritesPage', () => {
  beforeEach(() => {
    push.mockReset();
    vi.mocked(fetchFavorites).mockResolvedValue({
      favorites: [{ mountainId: 'mountain-1', mountainName: '高尾山' }],
      count: 1,
    });
  });

  it('関連聖地が1件なら詳細へ直接遷移する', async () => {
    vi.mocked(fetchMountainSacredPlaces).mockResolvedValue({
      sites: [{ id: 'site-1', name: '薬王院' }],
      count: 1,
    });
    const user = userEvent.setup();
    render(<FavoritesPage />);

    await user.click(await screen.findByRole('button', { name: /高尾山/ }));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/sacred-places/site-1'));
  });

  it('関連聖地が複数なら選択UIを表示する', async () => {
    vi.mocked(fetchMountainSacredPlaces).mockResolvedValue({
      sites: [
        { id: 'site-1', name: '薬王院' },
        { id: 'site-2', name: '高尾山口駅' },
      ],
      count: 2,
    });
    const user = userEvent.setup();
    render(<FavoritesPage />);

    await user.click(await screen.findByRole('button', { name: /高尾山/ }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('高尾山の聖地を選択');
    expect(screen.getByRole('link', { name: /薬王院/ })).toHaveAttribute(
      'href',
      '/sacred-places/site-1',
    );
  });

  it('お気に入りを解除すると一覧から取り除く', async () => {
    vi.mocked(removeFavorite).mockResolvedValue({ status: 'removed' });
    const user = userEvent.setup();
    render(<FavoritesPage />);

    await user.click(await screen.findByRole('button', { name: 'お気に入りを解除' }));
    await waitFor(() => expect(screen.queryByText('高尾山')).not.toBeInTheDocument());
    expect(screen.getByText('まだお気に入りに登録した山はありません')).toBeVisible();
  });
});
