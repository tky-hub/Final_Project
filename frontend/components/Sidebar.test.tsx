import { Sidebar } from '@/components/Sidebar';
import { useSidebar } from '@/components/SidebarProvider';
import { authClient } from '@/lib/auth-client';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/components/SidebarProvider', () => ({ useSidebar: vi.fn() }));
vi.mock('@/lib/auth-client', () => ({
  authClient: { useSession: vi.fn(), signOut: vi.fn() },
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

describe('Sidebar', () => {
  beforeEach(() => {
    vi.mocked(useSidebar).mockReturnValue({
      isOpen: true,
      open: vi.fn(),
      close: vi.fn(),
      toggle: vi.fn(),
    });
  });

  it('ゲストには公開導線と認証導線だけを表示する', () => {
    vi.mocked(authClient.useSession).mockReturnValue({
      data: null,
      isPending: false,
    } as unknown as ReturnType<typeof authClient.useSession>);

    render(<Sidebar />);

    expect(screen.getByRole('link', { name: 'ホーム' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'お問い合わせ' })).toHaveAttribute('href', '/contact');
    expect(screen.getByRole('link', { name: '利用について' })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: '新規登録' })).toHaveAttribute('href', '/sign-up');
    expect(screen.getByRole('link', { name: 'ログイン' })).toHaveAttribute('href', '/sign-in');
    expect(screen.queryByRole('link', { name: 'マイページ' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'コミュニティ' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '山・聖地管理' })).not.toBeInTheDocument();
  });

  it('一般会員には会員導線を表示し、管理導線を表示しない', () => {
    vi.mocked(authClient.useSession).mockReturnValue({
      data: { user: { id: 'user-id', role: 'user' } },
      isPending: false,
    } as unknown as ReturnType<typeof authClient.useSession>);

    render(<Sidebar />);

    expect(screen.getByRole('link', { name: 'マイページ' })).toHaveAttribute('href', '/mypage');
    expect(screen.getByRole('link', { name: 'コミュニティ' })).toHaveAttribute(
      'href',
      '/community',
    );
    expect(screen.getByRole('button', { name: 'ログアウト' })).toBeVisible();
    expect(screen.queryByRole('link', { name: '山・聖地管理' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '新規登録' })).not.toBeInTheDocument();
  });

  it('管理者には会員導線に加えて山・聖地管理を表示する', () => {
    vi.mocked(authClient.useSession).mockReturnValue({
      data: { user: { id: 'admin-id', role: 'admin' } },
      isPending: false,
    } as unknown as ReturnType<typeof authClient.useSession>);

    render(<Sidebar />);

    expect(screen.getByRole('link', { name: 'マイページ' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'コミュニティ' })).toBeVisible();
    expect(screen.getByRole('link', { name: '山・聖地管理' })).toHaveAttribute(
      'href',
      '/admin/places',
    );
  });
});
