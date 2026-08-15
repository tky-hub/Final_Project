import { MountainForm } from '@/features/admin-places/MountainForm';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

it('検索属性と選択した特徴タグを保存確認後に渡す', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(<MountainForm saving={false} onCancel={vi.fn()} onSave={onSave} />);

  await user.type(screen.getByLabelText(/山名かな/), 'たかおさん');
  await user.type(screen.getByLabelText(/^山名必須$/), '高尾山');
  await user.type(screen.getByLabelText(/都道府県/), '東京都');
  await user.type(screen.getByLabelText(/標高/), '599');
  await user.type(screen.getByLabelText(/緯度/), '35.625');
  await user.type(screen.getByLabelText(/経度/), '139.243');
  await user.type(screen.getByLabelText(/往復所要時間/), '180');
  await user.type(screen.getByLabelText(/属性情報の根拠URL/), 'https://example.com/mountain');
  await user.click(screen.getByLabelText('紅葉タグを付ける'));
  await user.type(screen.getByLabelText(/紅葉の根拠URL/), 'https://example.com/autumn');
  await user.click(screen.getByRole('button', { name: '入力内容を確認' }));

  expect(screen.getByRole('dialog')).toBeVisible();
  await user.click(screen.getByRole('button', { name: '保存する' }));
  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({
      name: '高尾山',
      searchAttributes: expect.objectContaining({
        roundTripMinutes: 180,
        dayTripSuitable: true,
        publicTransportAccess: 'good',
      }),
      featureTags: [
        expect.objectContaining({
          tagCode: 'autumn_leaves',
          sourceUrl: 'https://example.com/autumn',
        }),
      ],
    }),
  );
}, 10_000);
