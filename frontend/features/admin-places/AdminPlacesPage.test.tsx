import { AdminPlacesPage } from '@/features/admin-places/AdminPlacesPage';
import { adminPlacesApi } from '@/lib/api/admin-places';
import { authClient } from '@/lib/auth-client';
import { render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

const replaceMock = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: replaceMock }) }));
vi.mock('@/lib/auth-client', () => ({ authClient: { useSession: vi.fn() } }));
vi.mock('@/lib/api/admin-places', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/api/admin-places')>();
  return {
    ...original,
    adminPlacesApi: {
      findMountains: vi.fn(),
      findSacredPlaces: vi.fn(),
      findCategories: vi.fn(),
      createMountain: vi.fn(),
      updateMountain: vi.fn(),
      createSacredPlace: vi.fn(),
      updateSacredPlace: vi.fn(),
    },
  };
});

beforeEach(() => {
  vi.mocked(adminPlacesApi.findMountains).mockResolvedValue([]);
  vi.mocked(adminPlacesApi.findSacredPlaces).mockResolvedValue([]);
  vi.mocked(adminPlacesApi.findCategories).mockResolvedValue([]);
});

it('一般ユーザーには403相当の画面を表示し管理APIを呼ばない', () => {
  vi.mocked(authClient.useSession).mockReturnValue({
    data: { user: { role: 'user' } },
    isPending: false,
  } as unknown as ReturnType<typeof authClient.useSession>);
  render(<AdminPlacesPage />);
  expect(screen.getByRole('heading', { name: '管理者専用の画面です' })).toBeVisible();
  expect(adminPlacesApi.findMountains).not.toHaveBeenCalled();
});

it('未ログインなら戻り先付きでログインへ遷移する', () => {
  vi.mocked(authClient.useSession).mockReturnValue({
    data: null,
    isPending: false,
  } as unknown as ReturnType<typeof authClient.useSession>);
  render(<AdminPlacesPage />);
  expect(replaceMock).toHaveBeenCalledWith('/sign-in?next=%2Fadmin%2Fplaces');
});
