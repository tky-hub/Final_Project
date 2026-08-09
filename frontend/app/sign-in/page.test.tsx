import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SignInPage from './page';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/auth-client', () => ({ authClient: { signIn: { email: vi.fn() } } }));

describe('SignInPage', () => {
  it('新規登録画面への導線を表示する', () => {
    render(<SignInPage />);
    expect(screen.getByRole('link', { name: '新規登録' })).toHaveAttribute('href', '/sign-up');
  });
});
