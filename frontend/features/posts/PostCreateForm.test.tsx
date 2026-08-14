import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { PostCreateForm, matchCandidateToSite } from './PostCreateForm';
import {
  createPost,
  fetchRegisteredSites,
  resolvePostLocation,
  uploadPostPhoto,
} from '@/lib/api/posts';

const replace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/api/posts', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/api/posts')>();
  return {
    ...original,
    createPost: vi.fn(),
    fetchRegisteredSite: vi.fn(),
    fetchRegisteredSites: vi.fn(),
    resolvePostLocation: vi.fn(),
    uploadPostPhoto: vi.fn(),
  };
});

beforeAll(() => {
  Object.defineProperty(URL, 'createObjectURL', { value: vi.fn(() => 'blob:preview') });
  Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn() });
});

describe('matchCandidateToSite', () => {
  it('正規化名が一致する同一都道府県の聖地を返す', () => {
    const site = { id: 'site-1', name: '高尾山', prefecture: '東京都', lat: 35.625, lng: 139.244 };
    expect(
      matchCandidateToSite(
        { normalizedName: '高尾山', formattedAddress: '東京都八王子市', lat: 35.626, lng: 139.245 },
        [site],
        '東京都',
      ),
    ).toEqual(site);
  });
});

describe('PostCreateForm', () => {
  it('複数候補では選択するまで投稿できず、選択後に画像URLを渡して投稿する', async () => {
    const user = userEvent.setup();
    vi.mocked(resolvePostLocation).mockResolvedValue({
      candidates: [
        { normalizedName: '城山', formattedAddress: '東京都A市 城山', lat: 35.1, lng: 139.1 },
        { normalizedName: '城山', formattedAddress: '東京都B市 城山', lat: 35.2, lng: 139.2 },
      ],
    });
    vi.mocked(fetchRegisteredSites).mockResolvedValue([
      { id: 'site-1', name: '城山', prefecture: '東京都', lat: 35.1, lng: 139.1 },
      { id: 'site-2', name: '城山', prefecture: '東京都', lat: 35.2, lng: 139.2 },
    ]);
    vi.mocked(uploadPostPhoto).mockResolvedValue('https://example.com/photo.jpg');
    vi.mocked(createPost).mockResolvedValue({ postId: 'post-1', siteId: 'site-2' });

    render(<PostCreateForm />);
    await user.selectOptions(screen.getByRole('combobox', { name: /^都道府県/ }), '東京都');
    await user.type(screen.getByRole('textbox', { name: /^聖地名/ }), '城山');
    await user.click(screen.getByLabelText(/AIによる表記/));
    await user.click(screen.getByRole('button', { name: '位置候補を確認する' }));

    const submit = await screen.findByRole('button', { name: 'この内容で投稿する' });
    expect(submit).toBeDisabled();

    const candidates = screen.getAllByRole('radio');
    await user.click(candidates[1]);
    await user.upload(
      screen.getByLabelText(/^写真/),
      new File(['photo'], 'photo.png', { type: 'image/png' }),
    );
    await user.click(screen.getAllByRole('checkbox')[1]);
    expect(submit).toBeEnabled();
    await user.click(submit);

    await waitFor(() =>
      expect(createPost).toHaveBeenCalledWith({
        siteId: 'site-2',
        photoUrl: 'https://example.com/photo.jpg',
        caption: undefined,
      }),
    );
    expect(await screen.findByText('写真を投稿しました')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '自分の記録へ' })).toHaveAttribute(
      'href',
      '/mypage/memories',
    );
  });

  it('登録済み聖地と一致しない候補は位置情報を渡して新規聖地として投稿する', async () => {
    const user = userEvent.setup();
    vi.mocked(resolvePostLocation).mockResolvedValue({
      candidates: [
        {
          normalizedName: '新しい展望台',
          formattedAddress: '長野県A市 新しい展望台',
          lat: 36.123,
          lng: 138.456,
        },
      ],
    });
    vi.mocked(fetchRegisteredSites).mockResolvedValue([]);
    vi.mocked(uploadPostPhoto).mockResolvedValue('https://example.com/new.jpg');
    vi.mocked(createPost).mockResolvedValue({ postId: 'post-new', siteId: 'site-new' });

    render(<PostCreateForm />);
    await user.selectOptions(screen.getByRole('combobox', { name: /^都道府県/ }), '長野県');
    await user.type(screen.getByRole('textbox', { name: /^聖地名/ }), '新しい展望台');
    await user.click(screen.getAllByRole('checkbox')[0]);
    await user.click(screen.getAllByRole('checkbox')[1]);
    await user.click(screen.getByRole('button', { name: '位置候補を確認する' }));

    expect(await screen.findByText(/新しい聖地として登録します/)).toBeInTheDocument();
    await user.upload(
      screen.getByLabelText(/^写真/),
      new File(['photo'], 'photo.webp', { type: 'image/webp' }),
    );
    await user.click(screen.getByRole('button', { name: 'この内容で投稿する' }));

    await waitFor(() =>
      expect(createPost).toHaveBeenCalledWith({
        location: {
          prefecture: '長野県',
          normalizedName: '新しい展望台',
          formattedAddress: '長野県A市 新しい展望台',
          lat: 36.123,
          lng: 138.456,
        },
        photoUrl: 'https://example.com/new.jpg',
        caption: undefined,
      }),
    );
  });
});
