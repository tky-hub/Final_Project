import { MemoriesPage } from '@/features/memories/MemoriesPage';
import { deleteMemory, fetchMemories, fetchMemoriesSummary } from '@/lib/api/memories';
import type { MemoriesResponse, MemoriesSummary } from '@/types/memory';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/memories', () => ({
  fetchMemories: vi.fn(),
  fetchMemoriesSummary: vi.fn(),
  deleteMemory: vi.fn(),
}));

const response: MemoriesResponse = {
  items: [
    {
      postId: 'post-1',
      photoUrl: '/uploads/takao.jpg',
      caption: '紅葉がきれいでした。',
      recordedAt: '2026-08-07T03:00:00.000Z',
      placeType: 'sacred_site',
      site: { id: 'site-1', name: '薬王院', prefecture: '東京都' },
      mountain: { id: 'mountain-1', name: '高尾山' },
    },
  ],
  page: 1,
  limit: 20,
  totalCount: 1,
  hasNext: false,
};

const summary: MemoriesSummary = {
  recordCount: 1,
  mountainCount: 1,
  siteCount: 1,
  prefectureCount: 1,
  lastRecordedAt: '2026-08-07T03:00:00.000Z',
};

describe('MemoriesPage', () => {
  beforeEach(() => {
    vi.mocked(fetchMemories).mockReset().mockResolvedValue(response);
    vi.mocked(fetchMemoriesSummary).mockReset().mockResolvedValue(summary);
    vi.mocked(deleteMemory).mockReset().mockResolvedValue(undefined);
  });

  it('サマリーと記録カードを表示する', async () => {
    render(<MemoriesPage />);

    expect(await screen.findByText('高尾山')).toBeVisible();
    expect(screen.getByRole('heading', { name: '薬王院' })).toBeVisible();
    expect(screen.getByText('東京都')).toBeVisible();
    expect(screen.getByText('紅葉がきれいでした。')).toBeVisible();
    expect(screen.getByText('1座')).toBeVisible();
    expect(screen.getByRole('link', { name: '聖地詳細を見る' })).toHaveAttribute(
      'href',
      '/sacred-places/site-1',
    );
  });

  it('年月と並び順を同時に指定し、ページを1に戻す', async () => {
    const user = userEvent.setup();
    render(<MemoriesPage />);
    await screen.findByText('高尾山');

    await user.type(screen.getByLabelText('記録年月'), '2026-08');
    await user.selectOptions(screen.getByLabelText('並び順'), 'asc');

    await waitFor(() =>
      expect(fetchMemories).toHaveBeenLastCalledWith({
        yearMonth: '2026-08',
        sort: 'asc',
        page: 1,
        limit: 20,
      }),
    );
  });

  it('削除成功後に一覧とサマリーを再取得する', async () => {
    const user = userEvent.setup();
    render(<MemoriesPage />);
    await user.click(await screen.findByRole('button', { name: '削除' }));

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: '削除する' }));

    await waitFor(() => expect(deleteMemory).toHaveBeenCalledWith('post-1'));
    await waitFor(() => expect(fetchMemories).toHaveBeenCalledTimes(2));
    expect(fetchMemoriesSummary).toHaveBeenCalledTimes(2);
  });

  it('削除失敗時はカードを残してエラーを表示する', async () => {
    vi.mocked(deleteMemory).mockRejectedValue(new Error('failed'));
    const user = userEvent.setup();
    render(<MemoriesPage />);
    await user.click(await screen.findByRole('button', { name: '削除' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '削除する' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('記録を削除できませんでした');
    expect(screen.getByRole('heading', { name: '薬王院' })).toBeVisible();
  });

  it('初期空状態と絞り込み0件を区別する', async () => {
    vi.mocked(fetchMemories).mockResolvedValue({
      items: [],
      page: 1,
      limit: 20,
      totalCount: 0,
      hasNext: false,
    });
    vi.mocked(fetchMemoriesSummary).mockResolvedValue({
      recordCount: 0,
      mountainCount: 0,
      siteCount: 0,
      prefectureCount: 0,
      lastRecordedAt: null,
    });
    const user = userEvent.setup();
    render(<MemoriesPage />);

    expect(await screen.findByText('まだ登山・聖地巡礼の記録がありません')).toBeVisible();
    await user.type(screen.getByLabelText('記録年月'), '2026-08');
    expect(await screen.findByText('条件に一致する記録がありません')).toBeVisible();
    expect(screen.getByRole('button', { name: '絞り込みを解除' })).toBeVisible();
  });

  it('取得失敗時に再試行できる', async () => {
    vi.mocked(fetchMemories).mockRejectedValueOnce(new Error('failed'));
    const user = userEvent.setup();
    render(<MemoriesPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('記録を読み込めませんでした');
    await user.click(screen.getByRole('button', { name: 'もう一度試す' }));
    expect(await screen.findByText('高尾山')).toBeVisible();
  });
});
