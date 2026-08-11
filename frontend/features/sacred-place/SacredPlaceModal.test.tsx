import { SacredPlaceModal } from '@/features/sacred-place/SacredPlaceModal';
import { useSacredPlaceSummary } from '@/hooks/useSacredPlaceSummary';
import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/hooks/useIsMember', () => ({ useIsMember: () => false }));
vi.mock('@/hooks/useSacredPlaceSummary', () => ({ useSacredPlaceSummary: vi.fn() }));

it('モーダルでnullの写真URLを画像なし状態として表示する', () => {
  vi.mocked(useSacredPlaceSummary).mockReturnValue({
    place: {
      id: 'site-1',
      name: '写真のない聖地',
      prefecture: '東京都',
      photoUrl: null,
      description: null,
      mountainId: null,
      latestPost: null,
      isSeed: true,
    },
    isLoading: false,
    errorMessage: null,
  });

  render(<SacredPlaceModal siteId="site-1" onClose={vi.fn()} />);

  expect(screen.getByTestId('sacred-place-photo')).toHaveTextContent('写真はありません');
  expect(screen.getByTestId('sacred-place-description')).toHaveTextContent('紹介文は準備中です。');
});
