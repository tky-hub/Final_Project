import { ThreadEditPage } from '@/features/community/ThreadEditPage';
import { communityApi } from '@/lib/api/community';
import { authClient } from '@/lib/auth-client';
import type { ThreadDetail } from '@/types/community';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth-client', () => ({ authClient: { useSession: vi.fn() } }));
vi.mock('@/lib/api/community', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/api/community')>();
  return { ...original, communityApi: { findThread: vi.fn() } };
});

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

describe('ThreadEditPage', () => {
  it('他ユーザーには403相当の表示を返す', async () => {
    vi.mocked(authClient.useSession).mockReturnValue({
      data: { user: { id: 'other-user' } },
      isPending: false,
    } as ReturnType<typeof authClient.useSession>);
    vi.mocked(communityApi.findThread).mockResolvedValue({
      id: 'thread-id',
      title: 'タイトル',
      description: null,
      commentCount: 0,
      status: 'open',
      lastCommentedAt: '2026-08-02T00:00:00.000Z',
      createdAt: '2026-08-02T00:00:00.000Z',
      updatedAt: '2026-08-02T00:00:00.000Z',
      author: { userId: 'owner-id', nickname: '投稿者', avatarUrl: null },
      mountain: null,
      safetyNotice: '注意',
    } satisfies ThreadDetail);

    render(<ThreadEditPage threadId="thread-id" />);

    expect(await screen.findByText('このスレッドを編集する権限がありません')).toBeVisible();
    expect(screen.queryByRole('button', { name: '保存する' })).not.toBeInTheDocument();
  });
});
