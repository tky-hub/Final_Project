import { useHomeFilter } from '@/features/home/HomeFilterProvider';
import { MainMap } from '@/features/home/MainMap';
import { fetchMapPins } from '@/lib/api/map-pins';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/features/home/HomeFilterProvider', () => ({ useHomeFilter: vi.fn() }));
vi.mock('@/lib/api/map-pins', () => ({ fetchMapPins: vi.fn() }));
vi.mock('@/lib/auth-client', () => ({
  authClient: { useSession: () => ({ data: null }) },
}));
vi.mock('next/image', () => ({
  default: ({ alt, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} {...props} />
  ),
}));

describe('MainMap', () => {
  beforeEach(() => {
    vi.mocked(useHomeFilter).mockReturnValue({
      keyword: '',
      setKeyword: vi.fn(),
      categories: [],
      categoriesErrorMessage: null,
      selectedCategoryId: null,
      selectCategory: vi.fn(),
      places: [],
      isLoading: false,
      errorMessage: null,
      search: vi.fn(),
    });
  });

  it('ピンAPIが成功した場合は実データのピンを表示する', async () => {
    vi.mocked(fetchMapPins).mockResolvedValue([
      {
        id: 'site-1',
        name: '高尾山',
        prefecture: '東京都',
        lat: 35.625,
        lng: 139.244,
        thumbnailUrl: null,
        isSeed: true,
        authorId: null,
      },
    ]);

    render(<MainMap onPinClick={vi.fn()} />);

    expect(await screen.findByRole('button', { name: '高尾山' })).toBeInTheDocument();
  });

  it('ピンAPIが失敗した場合は開発用ピンを表示しない', async () => {
    vi.mocked(fetchMapPins).mockRejectedValue(new Error('network error'));

    render(<MainMap onPinClick={vi.fn()} />);

    expect(
      await screen.findByText('ピン情報の取得に失敗しました。時間をおいて再度お試しください。'),
    ).toBeInTheDocument();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryByText(/開発用|仮ピン/)).not.toBeInTheDocument();
  });
});
