import { ReportFormPage, reportSubmitErrorMessage } from '@/features/community/ReportFormPage';
import { communityApi } from '@/lib/api/community';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/community', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/api/community')>();
  return { ...original, communityApi: { createReport: vi.fn() } };
});

const targetId = 'f586c0df-14b2-42ba-a8b1-8850f60b006b';

describe('ReportFormPage', () => {
  beforeEach(() => vi.mocked(communityApi.createReport).mockReset());

  it('理由を必須として検証する', async () => {
    const user = userEvent.setup();
    render(<ReportFormPage targetType="thread" targetId={targetId} />);
    await user.click(screen.getByRole('button', { name: '通報を送信する' }));
    expect(screen.getByRole('alert')).toHaveTextContent('通報理由を選択してください。');
    expect(communityApi.createReport).not.toHaveBeenCalled();
  });

  it('対象と入力内容を送信し受付完了を表示する', async () => {
    vi.mocked(communityApi.createReport).mockResolvedValue({
      id: 'report-id',
      targetType: 'comment',
      targetId,
      reasonCode: 'nuisance',
      detail: '詳細',
      status: 'pending',
      createdAt: '2026-08-02T00:00:00.000Z',
    });
    const user = userEvent.setup();
    render(<ReportFormPage targetType="comment" targetId={targetId} />);
    await user.selectOptions(screen.getByLabelText(/通報理由/), 'nuisance');
    await user.type(screen.getByLabelText(/詳細/), '詳細');
    await user.click(screen.getByRole('button', { name: '通報を送信する' }));
    await waitFor(() =>
      expect(communityApi.createReport).toHaveBeenCalledWith({
        targetType: 'comment',
        targetId,
        reasonCode: 'nuisance',
        detail: '詳細',
      }),
    );
    expect(await screen.findByRole('heading', { name: '通報を受け付けました' })).toBeVisible();
  });

  it('重複通報に専用メッセージを割り当てる', () => {
    expect(reportSubmitErrorMessage({ status: 409, code: 'CONFLICT' })).toContain(
      'すでに受け付けています',
    );
  });
});
