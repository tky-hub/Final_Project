import { SacredPlaceDetailView } from '@/features/sacred-place/SacredPlaceDetailView';
import { useSacredPlaceDetail } from '@/hooks/useSacredPlaceDetail';
import type { SacredPlaceDetail } from '@/types/sacred-place-detail';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const push = vi.fn();
let isMember = false;

vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/hooks/useIsMember', () => ({ useIsMember: () => isMember }));
vi.mock('@/hooks/useSacredPlaceDetail', () => ({ useSacredPlaceDetail: vi.fn() }));

const detail: SacredPlaceDetail = {
  id: 'site-1',
  name: '高尾山の聖地',
  prefecture: '東京都',
  description: '運営が確認した紹介文です。',
  photoUrl: null,
  category: { id: 'category-1', name: 'アニメ', sortOrder: 10 },
  annictWorkId: null,
  mountain: {
    id: 'mountain-1',
    name: '高尾山',
    elevation: 599,
    difficulty: '初級',
    recommendedSeason: '春・秋',
  },
  packingList: [
    { equipmentName: '登山靴', requiredLevel: '必須' },
    { equipmentName: 'レインウェア', requiredLevel: '推奨' },
  ],
  posts: [
    {
      id: 'post-1',
      userId: 'user-1',
      nickname: '山好きさん',
      photoUrl: 'https://example.com/post.jpg',
      caption: '景色がきれいでした。',
      publishedAt: '2026-08-10T01:00:00.000Z',
    },
  ],
};

describe('SacredPlaceDetailView', () => {
  beforeEach(() => {
    push.mockReset();
    isMember = false;
    vi.mocked(useSacredPlaceDetail).mockReturnValue({
      detail,
      isLoading: false,
      errorMessage: null,
    });
  });

  it('実APIの詳細データを各セクションへ表示し、代表写真なし状態を扱う', () => {
    render(<SacredPlaceDetailView id="site-1" />);

    expect(screen.getByRole('heading', { name: '高尾山の聖地' })).toBeVisible();
    expect(screen.getByRole('complementary', { name: '安全に関するご案内' })).toHaveTextContent(
      '公式サービスで確認してください',
    );
    expect(screen.getByText('運営が確認した紹介文です。')).toBeVisible();
    expect(
      within(screen.getByTestId('sacred-place-hero-photo')).getByText('写真はありません'),
    ).toBeVisible();
    expect(screen.getByTestId('mountain-info-section')).toHaveTextContent('高尾山');
    expect(screen.getByTestId('packing-list-section')).toHaveTextContent('登山靴・必須');
    expect(screen.getByTestId('sacred-place-posts')).toHaveTextContent('景色がきれいでした。');
    expect(screen.getByRole('button', { name: 'この聖地について話す' })).toBeVisible();
  });

  it('APIエラー時はモックを表示せずエラー状態を表示する', () => {
    vi.mocked(useSacredPlaceDetail).mockReturnValue({
      detail: null,
      isLoading: false,
      errorMessage: '聖地情報が見つかりませんでした。',
    });

    render(<SacredPlaceDetailView id="missing" />);

    expect(screen.getByRole('alert')).toHaveTextContent('聖地情報が見つかりませんでした。');
    expect(screen.queryByText('確認用ピン')).not.toBeInTheDocument();
  });

  it('関連する山で絞り込んだコミュニティへ移動する', async () => {
    isMember = true;
    const user = userEvent.setup();
    render(<SacredPlaceDetailView id="site-1" />);

    await user.click(screen.getByRole('button', { name: 'この聖地について話す' }));

    expect(push).toHaveBeenCalledWith('/community?mountainId=mountain-1');
  });
});
