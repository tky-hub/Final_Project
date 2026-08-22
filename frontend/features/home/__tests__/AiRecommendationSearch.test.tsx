import { AiRecommendationSearch } from '@/features/home/AiRecommendationSearch';
import { useHomeFilter } from '@/features/home/HomeFilterProvider';
import { fetchMountainRecommendations } from '@/lib/api/mountain-recommendations';
import type { MountainRecommendationResponse } from '@/types/mountain-recommendation';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/features/home/HomeFilterProvider', () => ({ useHomeFilter: vi.fn() }));
vi.mock('@/lib/api/mountain-recommendations', () => ({
  fetchMountainRecommendations: vi.fn(),
}));

const conditions = {
  area: '東京都',
  difficulty: 'beginner' as const,
  season: 'autumn' as const,
  minElevation: null,
  maxElevation: null,
  maxRoundTripMinutes: 240,
  dayTrip: true,
  publicTransport: 'required' as const,
  features: ['autumn_leaves', 'scenic_view'] as const,
  sacredSiteTypes: [],
  workTitle: null,
  hasSacredSites: true,
};

const successfulResponse: MountainRecommendationResponse = {
  interpretedConditions: { ...conditions, features: [...conditions.features] },
  recommendations: [
    {
      mountainId: 'mountain-1',
      mountainName: '高尾山',
      matchedConditions: ['日帰り可', '紅葉', '展望'],
      facts: {
        prefecture: '東京都',
        elevation: 599,
        difficulty: 'beginner',
        recommendedSeason: '春・秋',
        roundTripMinutes: 210,
        dayTripSuitable: true,
        publicTransportAccess: 'good',
        publicTransportNotes: '駅から登山口へ徒歩で移動できます。',
        featureTags: ['autumn_leaves', 'scenic_view'],
        verifiedAt: '2026-08-01T00:00:00.000Z',
        sources: [],
      },
      reason: '登録済みの構造化情報で、日帰り可、紅葉、展望の条件に一致します。',
      sacredPlaces: [
        {
          id: 'site-1',
          name: '薬王院',
          type: 'temple',
          workTitle: null,
          officialReferences: [],
        },
      ],
    },
  ],
  fallback: null,
  disclaimer: '最新情報を確認してください。',
};

function fallbackResponse(
  reason: NonNullable<MountainRecommendationResponse['fallback']>['reason'],
): MountainRecommendationResponse {
  return {
    interpretedConditions:
      reason === 'CONDITIONS_INSUFFICIENT'
        ? {
            area: null,
            difficulty: null,
            season: null,
            minElevation: null,
            maxElevation: null,
            maxRoundTripMinutes: null,
            dayTrip: null,
            publicTransport: null,
            features: [],
            sacredSiteTypes: [],
            workTitle: null,
            hasSacredSites: null,
          }
        : { ...conditions, features: [...conditions.features] },
    recommendations: [],
    fallback: {
      useNormalSearch: true,
      reason,
      keyword: '東京の山',
      endpoint: '/api/sacred-places?keyword=東京の山',
    },
    disclaimer: '最新情報を確認してください。',
  };
}

describe('AiRecommendationSearch', () => {
  const highlightPlaces = vi.fn();
  const clearHighlightedPlaces = vi.fn();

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
      highlightPlaces,
      clearHighlightedPlaces,
    });
  });

  it('推薦結果と構造化された事実を表示し、関連聖地を地図で強調できる', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchMountainRecommendations).mockResolvedValue(successfulResponse);
    render(<AiRecommendationSearch onUseNormalSearch={vi.fn()} />);

    await user.type(screen.getByLabelText('どんな山に行きたいですか？'), '東京で日帰り紅葉');
    await user.click(screen.getByRole('button', { name: 'おすすめを探す' }));

    expect(await screen.findByRole('heading', { name: '高尾山' })).toBeInTheDocument();
    expect(screen.getByText('3時間30分')).toBeInTheDocument();
    expect(screen.getByText('アクセス良好')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '詳細を見る' })).toHaveAttribute(
      'href',
      '/sacred-places/site-1',
    );
    expect(screen.getByRole('button', { name: '地域：東京都を条件から外す' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /地図で見る/ }));
    expect(highlightPlaces).toHaveBeenCalledWith(['mountain-1', 'site-1']);
  });

  it('0件の場合は通常検索へ戻る導線を表示する', async () => {
    const user = userEvent.setup();
    const onUseNormalSearch = vi.fn();
    vi.mocked(fetchMountainRecommendations).mockResolvedValue(fallbackResponse('NO_MATCHES'));
    render(<AiRecommendationSearch onUseNormalSearch={onUseNormalSearch} />);

    await user.type(screen.getByLabelText('どんな山に行きたいですか？'), '東京の山');
    await user.click(screen.getByRole('button', { name: 'おすすめを探す' }));

    expect(
      await screen.findByText('条件に合う登録済みの山が見つかりませんでした。'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'この言葉で通常検索する' }));
    expect(onUseNormalSearch).toHaveBeenCalledWith('東京の山');
  });

  it('入力から推薦条件を読み取れない場合は条件追加を案内する', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchMountainRecommendations).mockResolvedValue(
      fallbackResponse('CONDITIONS_INSUFFICIENT'),
    );
    render(<AiRecommendationSearch onUseNormalSearch={vi.fn()} />);

    await user.type(screen.getByLabelText('どんな山に行きたいですか？'), 'おすすめ');
    await user.click(screen.getByRole('button', { name: 'おすすめを探す' }));

    expect(
      await screen.findByText(
        '推薦条件を読み取れませんでした。地域、所要時間、季節などを加えてみてください。',
      ),
    ).toBeInTheDocument();
  });

  it('AI APIが失敗しても通常検索へ戻れる', async () => {
    const user = userEvent.setup();
    const onUseNormalSearch = vi.fn();
    vi.mocked(fetchMountainRecommendations).mockRejectedValue(new Error('network error'));
    render(<AiRecommendationSearch onUseNormalSearch={onUseNormalSearch} />);

    await user.type(screen.getByLabelText('どんな山に行きたいですか？'), '東京の山');
    await user.click(screen.getByRole('button', { name: 'おすすめを探す' }));

    expect(
      await screen.findByText(
        'AI推薦を利用できませんでした。時間をおいて試すか、通常検索をご利用ください。',
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '通常検索で探す' }));
    expect(onUseNormalSearch).toHaveBeenCalledWith('東京の山');
  });

  it('空入力はAPIを呼ばず、入力エラーを表示する', async () => {
    const user = userEvent.setup();
    render(<AiRecommendationSearch onUseNormalSearch={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'おすすめを探す' }));

    expect(screen.getByRole('alert')).toHaveTextContent('おすすめの条件を入力してください。');
    expect(fetchMountainRecommendations).not.toHaveBeenCalled();
  });

  it('送信中はボタンを無効化して連打を防ぐ', async () => {
    const user = userEvent.setup();
    let finishRequest: ((value: MountainRecommendationResponse) => void) | undefined;
    vi.mocked(fetchMountainRecommendations).mockReturnValue(
      new Promise((resolve) => {
        finishRequest = resolve;
      }),
    );
    render(<AiRecommendationSearch onUseNormalSearch={vi.fn()} />);

    await user.type(screen.getByLabelText('どんな山に行きたいですか？'), '東京の山');
    await user.click(screen.getByRole('button', { name: 'おすすめを探す' }));

    const submittingButton = screen.getByRole('button', { name: /おすすめを探しています/ });
    expect(submittingButton).toBeDisabled();
    expect(fetchMountainRecommendations).toHaveBeenCalledTimes(1);

    finishRequest?.(successfulResponse);
    expect(await screen.findByRole('heading', { name: '高尾山' })).toBeInTheDocument();
  });
});
