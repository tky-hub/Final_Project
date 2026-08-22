import { useHomeFilter } from '@/features/home/HomeFilterProvider';
import { MainMap } from '@/features/home/MainMap';
import { fetchMapPins } from '@/lib/api/map-pins';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
      appliedKeyword: '',
      setKeyword: vi.fn(),
      categories: [],
      categoriesErrorMessage: null,
      selectedCategoryId: null,
      selectCategory: vi.fn(),
      places: [],
      isLoading: false,
      errorMessage: null,
      search: vi.fn(),
      highlightedPlaceIds: [],
      highlightPlaces: vi.fn(),
      clearHighlightedPlaces: vi.fn(),
    });
  });

  it('ピンAPIが成功した場合は実データのピンを表示する', async () => {
    vi.mocked(fetchMapPins).mockResolvedValue([
      {
        id: 'site-1',
        kind: 'mountain',
        mountainId: 'site-1',
        name: '高尾山',
        prefecture: '東京都',
        elevation: 599,
        lat: 35.625,
        lng: 139.244,
        siteId: 'site-1',
        siteIds: ['site-1'],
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
    expect(screen.getByRole('button', { name: 'もう一度試す' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /確認用ピン/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/開発用|仮ピン/)).not.toBeInTheDocument();
  });

  it('ピンAPIの失敗後に画面から再試行できる', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchMapPins)
      .mockRejectedValueOnce(new Error('network error'))
      .mockResolvedValueOnce([
        {
          id: 'site-retried',
          kind: 'mountain',
          mountainId: 'site-retried',
          name: '再取得した聖地',
          prefecture: '長野県',
          elevation: 1000,
          lat: 36.2,
          lng: 138.1,
          siteId: 'site-retried',
          siteIds: ['site-retried'],
          thumbnailUrl: null,
          isSeed: true,
          authorId: null,
        },
      ]);

    render(<MainMap onPinClick={vi.fn()} />);

    await user.click(await screen.findByRole('button', { name: 'もう一度試す' }));

    expect(await screen.findByRole('button', { name: '再取得した聖地' })).toBeInTheDocument();
    expect(screen.queryByText(/ピン情報の取得に失敗しました/)).not.toBeInTheDocument();
    expect(fetchMapPins).toHaveBeenCalledTimes(2);
  });

  it('AI推薦の関連聖地ピンだけを強調する', async () => {
    vi.mocked(useHomeFilter).mockReturnValue({
      keyword: '',
      appliedKeyword: '',
      setKeyword: vi.fn(),
      categories: [],
      categoriesErrorMessage: null,
      selectedCategoryId: null,
      selectCategory: vi.fn(),
      places: [],
      isLoading: false,
      errorMessage: null,
      search: vi.fn(),
      highlightedPlaceIds: ['site-1'],
      highlightPlaces: vi.fn(),
      clearHighlightedPlaces: vi.fn(),
    });
    vi.mocked(fetchMapPins).mockResolvedValue([
      {
        id: 'site-1',
        kind: 'mountain',
        mountainId: 'site-1',
        name: '推薦された聖地',
        prefecture: '東京都',
        elevation: 599,
        lat: 35.625,
        lng: 139.244,
        siteId: 'site-1',
        siteIds: ['site-1'],
        thumbnailUrl: null,
        isSeed: true,
        authorId: null,
      },
      {
        id: 'site-2',
        kind: 'mountain',
        mountainId: 'site-2',
        name: '推薦対象外の聖地',
        prefecture: '神奈川県',
        elevation: 800,
        lat: 35.3,
        lng: 139.1,
        siteId: 'site-2',
        siteIds: ['site-2'],
        thumbnailUrl: null,
        isSeed: true,
        authorId: null,
      },
    ]);

    render(<MainMap onPinClick={vi.fn()} />);

    expect(await screen.findByText('AI推薦に関連する聖地ピンを強調しています')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '推薦された聖地' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(screen.getByRole('button', { name: '推薦対象外の聖地' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('静岡県の検索結果として富士山ピンを表示する', async () => {
    vi.mocked(useHomeFilter).mockReturnValue({
      keyword: '静岡県',
      appliedKeyword: '静岡県',
      setKeyword: vi.fn(),
      categories: [],
      categoriesErrorMessage: null,
      selectedCategoryId: null,
      selectCategory: vi.fn(),
      places: [
        {
          id: 'mountain-fuji',
          kind: 'mountain',
          mountainId: 'mountain-fuji',
          name: '富士山',
          prefecture: '山梨県 静岡県',
          elevation: 3776,
          lat: 35.360738,
          lng: 138.727373,
          siteId: null,
          siteIds: [],
          thumbnailUrl: null,
          isSeed: true,
          authorId: null,
        },
      ],
      isLoading: false,
      errorMessage: null,
      search: vi.fn(),
      highlightedPlaceIds: [],
      highlightPlaces: vi.fn(),
      clearHighlightedPlaces: vi.fn(),
    });
    vi.mocked(fetchMapPins).mockResolvedValue([]);

    render(<MainMap onPinClick={vi.fn()} />);

    expect(screen.getByRole('button', { name: '富士山' })).toBeInTheDocument();
  });
});
