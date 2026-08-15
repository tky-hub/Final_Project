import { MypageHome } from '@/features/mypage/MypageHome';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock('@/lib/auth-client', () => ({
  authClient: {
    useSession: () => ({ data: { user: { name: '山田' } } }),
    signOut: vi.fn(),
  },
}));

describe('MypageHome', () => {
  it('プロフィール、お気に入り、記録の実在ルートへ移動できる', () => {
    render(<MypageHome />);

    expect(screen.getByRole('link', { name: /公開プロフィール/ })).toHaveAttribute(
      'href',
      '/mypage/profile',
    );
    expect(screen.getByRole('link', { name: /お気に入り/ })).toHaveAttribute(
      'href',
      '/mypage/favorites',
    );
    expect(screen.getByRole('link', { name: /登山・聖地巡礼の記録/ })).toHaveAttribute(
      'href',
      '/mypage/memories',
    );
  });

  it('コミュニティ導線を実在ルートへ向け、廃止ルートを表示しない', () => {
    render(<MypageHome />);

    expect(screen.getByRole('link', { name: 'コミュニティ' })).toHaveAttribute(
      'href',
      '/community',
    );
    expect(document.querySelector('a[href="/mypage/threads"]')).not.toBeInTheDocument();
    expect(document.querySelector('a[href="/mypage/edit"]')).not.toBeInTheDocument();
  });
});
