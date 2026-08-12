import { AnnouncementsSection } from '@/features/home/AnnouncementsSection';
import { useAnnouncements } from '@/hooks/useAnnouncements';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/hooks/useAnnouncements', () => ({ useAnnouncements: vi.fn() }));

describe('AnnouncementsSection', () => {
  beforeEach(() => {
    vi.mocked(useAnnouncements).mockReturnValue({
      announcements: [
        {
          id: 'announcement-1',
          title: '運営からのお知らせ',
          content: 'サービス更新内容です。',
          publishedAt: '2026-08-12T00:00:00.000Z',
        },
      ],
      isLoading: false,
      errorMessage: null,
    });
  });

  it('実API由来のお知らせを運営告知として表示する', () => {
    render(<AnnouncementsSection />);

    expect(screen.getByRole('heading', { name: '運営からのお知らせ', level: 2 })).toBeVisible();
    expect(screen.getByText('サービス更新内容です。')).toBeVisible();
    expect(screen.queryByText(/リアルタイム|公式防災/)).not.toBeInTheDocument();
  });

  it('取得失敗時はモック告知を表示しない', () => {
    vi.mocked(useAnnouncements).mockReturnValue({
      announcements: [],
      isLoading: false,
      errorMessage: 'お知らせの取得に失敗しました。',
    });

    render(<AnnouncementsSection />);

    expect(screen.getByRole('status')).toHaveTextContent('お知らせの取得に失敗しました。');
    expect(screen.queryByText('サービス更新内容です。')).not.toBeInTheDocument();
  });
});
