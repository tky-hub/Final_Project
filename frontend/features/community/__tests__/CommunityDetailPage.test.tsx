import { CommunityDetailPage } from '@/features/community/CommunityDetailPage';
import { communityApi } from '@/lib/api/community';
import { authClient } from '@/lib/auth-client';
import { fetchMountainSacredPlaces } from '@/lib/api/favorites';
import type { ThreadDetail } from '@/types/community';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

vi.mock('@/lib/auth-client', () => ({
  authClient: { useSession: vi.fn() },
}));
vi.mock('@/lib/api/favorites', () => ({ fetchMountainSacredPlaces: vi.fn() }));

vi.mock('@/lib/api/community', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/api/community')>();
  return {
    ...original,
    communityApi: {
      findThread: vi.fn(),
      findComments: vi.fn(),
      createComment: vi.fn(),
      updateComment: vi.fn(),
      removeComment: vi.fn(),
      removeThread: vi.fn(),
      findPublicProfile: vi.fn(),
    },
  };
});

const baseThread: ThreadDetail = {
  id: 'thread-id',
  title: '高尾山について',
  description: '初心者向けの情報交換です。',
  commentCount: 0,
  status: 'open',
  lastCommentedAt: '2026-08-01T00:00:00.000Z',
  createdAt: '2026-08-01T00:00:00.000Z',
  updatedAt: '2026-08-01T00:00:00.000Z',
  author: { userId: 'owner-id', nickname: '投稿者', avatarUrl: null },
  mountain: null,
  safetyNotice: '公式情報も確認してください。',
};

describe('CommunityDetailPage', () => {
  beforeEach(() => {
    vi.mocked(authClient.useSession).mockReturnValue({
      data: { user: { id: 'owner-id' } },
      isPending: false,
    } as ReturnType<typeof authClient.useSession>);
    vi.mocked(communityApi.findThread).mockResolvedValue(baseThread);
    vi.mocked(communityApi.findComments).mockResolvedValue({
      items: [],
      page: 1,
      limit: 20,
      totalCount: 0,
      hasNext: false,
    });
    vi.mocked(communityApi.createComment).mockResolvedValue({
      id: 'comment-id',
      threadId: 'thread-id',
      content: '参考になりました',
      createdAt: '2026-08-01T01:00:00.000Z',
      updatedAt: '2026-08-01T01:00:00.000Z',
      author: { userId: 'owner-id', nickname: '投稿者', avatarUrl: null },
    });
    vi.mocked(communityApi.updateComment).mockResolvedValue({
      id: 'comment-id',
      threadId: 'thread-id',
      content: '更新後',
      createdAt: '2026-08-01T01:00:00.000Z',
      updatedAt: '2026-08-02T01:00:00.000Z',
      author: { userId: 'owner-id', nickname: '投稿者', avatarUrl: null },
    });
    vi.mocked(communityApi.removeComment).mockResolvedValue(undefined);
    vi.mocked(communityApi.removeThread).mockResolvedValue(undefined);
    vi.mocked(fetchMountainSacredPlaces).mockResolvedValue({ sites: [], count: 0 });
  });

  it('本人に編集・削除を表示し、closedスレッドでは投稿を無効化する', async () => {
    vi.mocked(communityApi.findThread).mockResolvedValue({ ...baseThread, status: 'closed' });
    render(<CommunityDetailPage threadId="thread-id" />);

    expect(await screen.findByRole('heading', { name: '高尾山について' })).toBeVisible();
    expect(screen.getByRole('link', { name: /編集/ })).toBeVisible();
    expect(screen.getByRole('button', { name: /削除/ })).toBeVisible();
    expect(screen.getByLabelText('コメントを投稿')).toBeDisabled();
    expect(screen.getByRole('button', { name: '投稿する' })).toBeDisabled();
  });

  it('コメントを投稿して一覧とスレッドを再取得する', async () => {
    const user = userEvent.setup();
    render(<CommunityDetailPage threadId="thread-id" />);
    await screen.findByRole('heading', { name: '高尾山について' });

    await user.type(screen.getByLabelText('コメントを投稿'), '参考になりました');
    await user.click(screen.getByRole('button', { name: '投稿する' }));

    await waitFor(() =>
      expect(communityApi.createComment).toHaveBeenCalledWith('thread-id', '参考になりました'),
    );
    await waitFor(() => expect(communityApi.findThread).toHaveBeenCalledTimes(2));
  });

  it('本人のコメントを編集して再同期する', async () => {
    const user = userEvent.setup();
    vi.mocked(communityApi.findComments).mockResolvedValue({
      items: [
        {
          id: 'comment-id',
          threadId: 'thread-id',
          content: '編集前',
          createdAt: '2026-08-01T01:00:00.000Z',
          updatedAt: '2026-08-01T01:00:00.000Z',
          author: { userId: 'owner-id', nickname: '投稿者', avatarUrl: null },
        },
      ],
      page: 1,
      limit: 20,
      totalCount: 1,
      hasNext: false,
    });
    render(<CommunityDetailPage threadId="thread-id" />);
    await screen.findByText('編集前');

    await user.click(screen.getByRole('button', { name: 'コメントを編集' }));
    const editor = screen.getByLabelText('コメント内容を編集');
    await user.clear(editor);
    await user.type(editor, '更新後');
    await user.click(screen.getByRole('button', { name: '保存する' }));

    await waitFor(() =>
      expect(communityApi.updateComment).toHaveBeenCalledWith('comment-id', {
        content: '更新後',
        updatedAt: '2026-08-01T01:00:00.000Z',
      }),
    );
    await waitFor(() => expect(communityApi.findThread).toHaveBeenCalledTimes(2));
  });

  it('山に関連する聖地詳細への導線を表示する', async () => {
    vi.mocked(communityApi.findThread).mockResolvedValue({
      ...baseThread,
      mountain: { id: 'mountain-id', name: '高尾山', prefecture: '東京都', elevation: 599 },
    });
    vi.mocked(fetchMountainSacredPlaces).mockResolvedValue({
      sites: [{ id: 'site-id', name: '薬王院' }],
      count: 1,
    });

    render(<CommunityDetailPage threadId="thread-id" />);

    expect(await screen.findByRole('link', { name: '薬王院' })).toHaveAttribute(
      'href',
      '/sacred-places/site-id',
    );
  });
});
