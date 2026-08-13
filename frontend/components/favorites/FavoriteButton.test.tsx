import { FavoriteButton } from '@/components/favorites/FavoriteButton';
import { addFavorite, fetchFavorites, removeFavorite } from '@/lib/api/favorites';
import { authClient } from '@/lib/auth-client';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/favorites', () => ({
  addFavorite: vi.fn(),
  fetchFavorites: vi.fn(),
  removeFavorite: vi.fn(),
}));
vi.mock('@/lib/auth-client', () => ({ authClient: { useSession: vi.fn() } }));

describe('FavoriteButton', () => {
  beforeEach(() => {
    vi.mocked(authClient.useSession).mockReturnValue({
      data: { user: { id: 'user-1' }, session: {} },
      isPending: false,
    } as ReturnType<typeof authClient.useSession>);
    vi.mocked(fetchFavorites).mockResolvedValue({ favorites: [], count: 0 });
  });

  it('現在状態を取得して登録できる', async () => {
    vi.mocked(addFavorite).mockResolvedValue({ status: 'added' });
    const user = userEvent.setup();
    render(<FavoriteButton mountainId="mountain-1" />);

    const button = await screen.findByRole('button', { name: 'お気に入りに登録' });
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);

    expect(addFavorite).toHaveBeenCalledWith('mountain-1');
    expect(screen.getByRole('button', { name: 'お気に入りから解除' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('更新失敗時は状態を変えずエラーを表示する', async () => {
    vi.mocked(removeFavorite).mockRejectedValue(new Error('failed'));
    const user = userEvent.setup();
    render(<FavoriteButton mountainId="mountain-1" initialIsFavorite />);
    await user.click(screen.getByRole('button', { name: 'お気に入りから解除' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('お気に入りを解除できませんでした');
    expect(screen.getByRole('button', { name: 'お気に入りから解除' })).toBeVisible();
  });
});
