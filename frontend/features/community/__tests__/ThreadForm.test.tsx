import { ThreadForm } from '@/features/community/ThreadForm';
import { communityApi } from '@/lib/api/community';
import type { ThreadDetail, ThreadSummary } from '@/types/community';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const pushMock = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: pushMock }) }));
vi.mock('@/lib/api/community', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/api/community')>();
  return {
    ...original,
    communityApi: { createThread: vi.fn(), updateThread: vi.fn() },
  };
});

const saved: ThreadSummary = {
  id: 'thread-id',
  title: 'タイトル',
  description: null,
  commentCount: 0,
  status: 'open',
  lastCommentedAt: '2026-08-02T00:00:00.000Z',
  createdAt: '2026-08-02T00:00:00.000Z',
  updatedAt: '2026-08-02T00:00:00.000Z',
  author: { userId: 'user-id', nickname: '投稿者', avatarUrl: null },
  mountain: null,
};

describe('ThreadForm', () => {
  beforeEach(() => {
    pushMock.mockReset();
    vi.mocked(communityApi.createThread).mockResolvedValue(saved);
    vi.mocked(communityApi.updateThread).mockResolvedValue(saved);
  });

  it('必須・UUID形式を検証する', async () => {
    const user = userEvent.setup();
    render(<ThreadForm mode="create" initialMountainId="invalid" />);

    await user.click(screen.getByRole('button', { name: '作成する' }));

    expect(screen.getByText('タイトルを入力してください。')).toBeVisible();
    expect(screen.getByText('山IDはUUID形式で入力してください。')).toBeVisible();
    expect(communityApi.createThread).not.toHaveBeenCalled();
  });

  it('聖地から受け取った山IDで作成し、詳細へ遷移する', async () => {
    const user = userEvent.setup();
    const mountainId = 'f586c0df-14b2-42ba-a8b1-8850f60b006b';
    render(<ThreadForm mode="create" initialMountainId={mountainId} />);

    await user.type(screen.getByLabelText(/タイトル/), '高尾山について');
    await user.click(screen.getByRole('button', { name: '作成する' }));

    await waitFor(() =>
      expect(communityApi.createThread).toHaveBeenCalledWith({
        title: '高尾山について',
        description: null,
        mountainId,
      }),
    );
    expect(pushMock).toHaveBeenCalledWith('/community/thread-id');
  });

  it('編集時に既存値とupdatedAtを送信する', async () => {
    const user = userEvent.setup();
    const thread: ThreadDetail = { ...saved, safetyNotice: '注意' };
    render(<ThreadForm mode="edit" thread={thread} />);

    expect(screen.getByLabelText(/タイトル/)).toHaveValue('タイトル');
    await user.click(screen.getByRole('button', { name: '保存する' }));

    await waitFor(() =>
      expect(communityApi.updateThread).toHaveBeenCalledWith(
        'thread-id',
        expect.objectContaining({ updatedAt: thread.updatedAt }),
      ),
    );
  });
});
