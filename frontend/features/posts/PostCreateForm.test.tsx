import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { PostCreateForm } from './PostCreateForm';
import {
  createPlaceRegistrationRequest,
  createPost,
  fetchPlaceCandidates,
  uploadPostPhoto,
} from '@/lib/api/posts';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/api/posts', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/api/posts')>();
  return {
    ...original,
    createPlaceRegistrationRequest: vi.fn(),
    createPost: vi.fn(),
    fetchPlaceCandidates: vi.fn(),
    fetchRegisteredSite: vi.fn(),
    uploadPostPhoto: vi.fn(),
  };
});

beforeAll(() => {
  Object.defineProperty(URL, 'createObjectURL', { value: vi.fn(() => 'blob:preview') });
  Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn() });
});

describe('PostCreateForm', () => {
  it('登録済みの山を選択して、クライアント座標を送らずに投稿する', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchPlaceCandidates).mockResolvedValue([
      {
        type: 'mountain',
        id: '10000000-0000-4000-8000-000000000001',
        name: '高尾山',
        nameKana: 'たかおさん',
        prefecture: '東京都',
        lat: 35.625,
        lng: 139.244,
        sourceUrl: 'https://example.com/takao',
        verifiedAt: '2026-08-15T00:00:00.000Z',
        mountain: null,
      },
    ]);
    vi.mocked(uploadPostPhoto).mockResolvedValue('/uploads/posts/photo.jpg');
    vi.mocked(createPost).mockResolvedValue({
      postId: 'post-1',
      siteId: null,
      mountainId: '10000000-0000-4000-8000-000000000001',
    });

    render(<PostCreateForm />);
    await user.selectOptions(screen.getByRole('combobox', { name: /^都道府県/ }), '東京都');
    await user.type(screen.getByRole('textbox', { name: /^山名・聖地名/ }), '高尾山');
    await user.click(screen.getByRole('button', { name: '登録済みの山・聖地を検索する' }));
    expect(await screen.findByRole('radio')).toBeChecked();
    await user.upload(
      screen.getByLabelText(/^写真/),
      new File(['photo'], 'photo.png', { type: 'image/png' }),
    );
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'この内容で投稿する' }));

    await waitFor(() =>
      expect(createPost).toHaveBeenCalledWith({
        mountainId: '10000000-0000-4000-8000-000000000001',
        photoUrl: '/uploads/posts/photo.jpg',
        caption: undefined,
      }),
    );
    expect(await screen.findByText('写真を投稿しました')).toBeInTheDocument();
  });

  it('検索結果が0件の場合は未登録場所を申請し、投稿は作成しない', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchPlaceCandidates).mockResolvedValue([]);
    vi.mocked(createPlaceRegistrationRequest).mockResolvedValue({
      id: 'request-1',
      placeType: 'sacred_site',
      name: '新しい展望台',
      prefecture: '長野県',
      referenceUrl: null,
      note: null,
      status: 'pending',
      rejectionReason: null,
      approvedMountainId: null,
      approvedSiteId: null,
      createdAt: '2026-08-15T00:00:00.000Z',
    });

    render(<PostCreateForm />);
    await user.selectOptions(screen.getByRole('combobox', { name: /^都道府県/ }), '長野県');
    await user.type(screen.getByRole('textbox', { name: /^山名・聖地名/ }), '新しい展望台');
    await user.click(screen.getByRole('button', { name: '登録済みの山・聖地を検索する' }));
    expect(await screen.findByText(/未登録場所として申請できます/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'この場所を申請する' }));

    await waitFor(() =>
      expect(createPlaceRegistrationRequest).toHaveBeenCalledWith({
        placeType: 'sacred_site',
        name: '新しい展望台',
        prefecture: '長野県',
        referenceUrl: undefined,
        note: undefined,
      }),
    );
    expect(createPost).not.toHaveBeenCalled();
  });
});
