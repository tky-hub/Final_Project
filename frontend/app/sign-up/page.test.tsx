import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SignUpPage from './page';
import { authClient } from '@/lib/auth-client';

const replace = vi.fn();
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, refresh }) }));
vi.mock('@/lib/auth-client', () => ({ authClient: { signUp: { email: vi.fn() } } }));
const signUp = vi.mocked(authClient.signUp.email);

async function completeForm() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('表示名'), '山田 花子');
  await user.type(screen.getByLabelText('メールアドレス'), 'hanako@example.com');
  await user.type(
    document.querySelector<HTMLInputElement>('input[name="password"]')!,
    'password123',
  );
  await user.type(screen.getByLabelText('パスワード（確認）'), 'password123');
  return user;
}

describe('SignUpPage', () => {
  beforeEach(() => {
    replace.mockReset();
    refresh.mockReset();
    signUp.mockReset();
  });
  it('ログインへの導線を表示する', () => {
    render(<SignUpPage />);
    expect(screen.getByRole('link', { name: 'ログイン' })).toHaveAttribute('href', '/sign-in');
  });
  it('空入力を検証する', () => {
    render(<SignUpPage />);
    fireEvent.submit(screen.getByRole('button', { name: '会員登録する' }).closest('form')!);
    expect(screen.getByText('表示名を入力してください。')).toBeInTheDocument();
    expect(screen.getByText('メールアドレスを入力してください。')).toBeInTheDocument();
    expect(screen.getByText('パスワードを入力してください。')).toBeInTheDocument();
    expect(screen.getByText('確認用パスワードを入力してください。')).toBeInTheDocument();
    expect(signUp).not.toHaveBeenCalled();
  });
  it('登録成功後にマイページへ遷移する', async () => {
    signUp.mockResolvedValue({ data: {} as never, error: null });
    render(<SignUpPage />);
    const user = await completeForm();
    await user.click(screen.getByRole('button', { name: '会員登録する' }));
    await waitFor(() =>
      expect(signUp).toHaveBeenCalledWith({
        name: '山田 花子',
        email: 'hanako@example.com',
        password: 'password123',
      }),
    );
    expect(replace).toHaveBeenCalledWith('/mypage');
    expect(refresh).toHaveBeenCalled();
  });
  it('重複メールを案内する', async () => {
    signUp.mockResolvedValue({
      data: null,
      error: { code: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL', status: 422 } as never,
    });
    render(<SignUpPage />);
    const user = await completeForm();
    await user.click(screen.getByRole('button', { name: '会員登録する' }));
    expect(
      await screen.findByText(
        'このメールアドレスは既に登録されています。ログインをお試しください。',
      ),
    ).toBeInTheDocument();
  });
  it('通信失敗を案内する', async () => {
    signUp.mockRejectedValue(new TypeError('Failed to fetch'));
    render(<SignUpPage />);
    const user = await completeForm();
    await user.click(screen.getByRole('button', { name: '会員登録する' }));
    expect(
      await screen.findByText('通信に失敗しました。時間をおいてもう一度お試しください。'),
    ).toBeInTheDocument();
  });
});
