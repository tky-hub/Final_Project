import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SignInPage from './page';

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
  signInEmail: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mocks.replace, refresh: mocks.refresh }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/auth-client', () => ({
  authClient: { signIn: { email: mocks.signInEmail } },
}));

describe('SignInPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('新規登録画面への導線を表示する', () => {
    render(<SignInPage />);
    expect(screen.getByRole('link', { name: '新規登録' })).toHaveAttribute('href', '/sign-up');
  });

  it.each([
    ['admin', '/admin/places'],
    ['user', '/mypage'],
  ] as const)('%sでログインすると%sへ遷移する', async (role, destination) => {
    const user = userEvent.setup();
    mocks.signInEmail.mockResolvedValue({
      data: {
        user: {
          id: `${role}-id`,
          name: role,
          email: `${role}@example.test`,
          emailVerified: true,
          role,
        },
      },
      error: null,
    });

    render(<SignInPage />);
    await user.type(
      screen.getByRole('textbox', { name: 'メールアドレス' }),
      `${role}@example.test`,
    );
    await user.type(screen.getByLabelText('パスワード'), 'password123');
    await user.click(screen.getByRole('button', { name: 'ログイン' }));

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith(destination));
    expect(mocks.refresh).toHaveBeenCalledOnce();
  });
});
