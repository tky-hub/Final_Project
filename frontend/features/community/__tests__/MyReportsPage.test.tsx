import { MyReportsPage } from '@/features/community/MyReportsPage';
import { communityApi } from '@/lib/api/community';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/community', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/api/community')>();
  return { ...original, communityApi: { findMyReports: vi.fn() } };
});

describe('MyReportsPage', () => {
  beforeEach(() => {
    vi.mocked(communityApi.findMyReports).mockResolvedValue({
      items: [
        {
          id: 'report-id',
          targetType: 'thread',
          targetId: 'target-id',
          reasonCode: 'defamation',
          detail: null,
          status: 'pending',
          createdAt: '2026-08-02T00:00:00.000Z',
        },
      ],
      page: 1,
      limit: 20,
      totalCount: 1,
      hasNext: false,
    });
  });

  it('対象種別・理由・状態・日時を表示する', async () => {
    render(<MyReportsPage />);
    expect(await screen.findByText('スレッドへの通報')).toBeVisible();
    expect(screen.getByText('理由：誹謗中傷')).toBeVisible();
    expect(screen.getByText('受付済み')).toBeVisible();
    expect(screen.getByText(/通報日時/)).toBeVisible();
  });
});
