import { CommunityListPage } from '@/features/community/CommunityListPage';
import { communityApi } from '@/lib/api/community';
import type { ThreadSummary } from '@/types/community';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const pushMock = vi.fn();
let currentSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
  usePathname: () => '/community',
  useSearchParams: () => currentSearchParams,
}));

vi.mock('@/lib/api/community', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/api/community')>();
  return {
    ...original,
    communityApi: {
      findThreads: vi.fn(),
      findPublicProfile: vi.fn(),
    },
  };
});

const thread: ThreadSummary = {
  id: 'thread-id',
  title: '高尾山の初心者ルート',
  description: '安全なルートを教えてください。',
  commentCount: 3,
  status: 'open',
  lastCommentedAt: '2026-08-01T03:00:00.000Z',
  createdAt: '2026-08-01T00:00:00.000Z',
  updatedAt: '2026-08-01T00:00:00.000Z',
  author: { userId: 'user-id', nickname: '山好き', avatarUrl: null },
  mountain: { id: 'mountain-id', name: '高尾山', prefecture: '東京都', elevation: 599 },
};

describe('CommunityListPage', () => {
  beforeEach(() => {
    pushMock.mockReset();
    currentSearchParams = new URLSearchParams();
    vi.mocked(communityApi.findThreads).mockResolvedValue({
      items: [thread],
      page: 1,
      limit: 20,
      totalCount: 1,
      hasNext: false,
    });
    vi.mocked(communityApi.findPublicProfile).mockResolvedValue({
      userId: 'user-id',
      nickname: '山好き',
      avatarUrl: null,
      bio: '週末に登山しています。',
      profileRegistered: true,
    });
  });

  it('スレッドと投稿者情報を表示し、公開プロフィールを開く', async () => {
    const user = userEvent.setup();
    render(<CommunityListPage />);

    expect(await screen.findByRole('heading', { name: '高尾山の初心者ルート' })).toBeVisible();
    expect(screen.getByText('高尾山（東京都・599m）')).toBeVisible();
    expect(screen.getByText('3件')).toBeVisible();

    await user.click(screen.getByRole('button', { name: '山好きさんの公開プロフィールを表示' }));
    expect(await screen.findByRole('dialog', { name: '公開プロフィール' })).toBeVisible();
    expect(await screen.findByText('週末に登山しています。')).toBeVisible();
  });

  it('検索条件をURLクエリへ反映する', async () => {
    const user = userEvent.setup();
    render(<CommunityListPage />);
    await screen.findByText('高尾山の初心者ルート');

    await user.type(screen.getByLabelText('キーワード'), '初心者');
    await user.selectOptions(screen.getByLabelText('状態'), 'open');
    await user.click(screen.getByRole('button', { name: '検索する' }));

    await waitFor(() =>
      expect(pushMock).toHaveBeenCalledWith(
        '/community?keyword=%E5%88%9D%E5%BF%83%E8%80%85&status=open',
      ),
    );
  });
});
