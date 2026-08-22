import { PrismaService } from '../../prisma/prisma.service';
import { RecommendationConditionExtractorService } from './recommendation-condition-extractor.service';
import type { RecommendationConditions } from './recommendation-conditions';
import { MountainsRecommendationService } from './mountains-recommendation.service';

const baseConditions: RecommendationConditions = {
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
};

const candidate = {
  id: 'mountain-1',
  name: '高尾山',
  nameKana: 'たかおさん',
  prefecture: '東京都',
  elevation: 599,
  difficulty: 'beginner',
  recommendedSeason: '春・秋',
  searchAttributes: {
    roundTripMinutes: 240,
    dayTripSuitable: true,
    publicTransportAccess: 'good',
    publicTransportNotes: '高尾山口駅から徒歩',
    sourceUrl: 'https://example.com/route',
    verifiedAt: new Date('2026-08-10T00:00:00.000Z'),
  },
  tags: [
    {
      tagCode: 'autumn_leaves',
      sourceUrl: 'https://example.com/autumn',
      verifiedAt: new Date('2026-08-10T00:00:00.000Z'),
    },
  ],
  references: [],
  sacredSites: [
    {
      id: 'site-1',
      name: 'ヤマノススメ公式登場地・高尾山',
      sacredSiteType: 'anime',
      workTitle: 'ヤマノススメ Next Summit',
      references: [
        {
          sourceType: 'anime_official',
          title: '公式ストーリー',
          sourceUrl: 'https://example.com/story',
          verifiedAt: new Date('2026-08-10T00:00:00.000Z'),
        },
      ],
    },
  ],
};

const sacredConditionCases: Array<
  [string, Partial<RecommendationConditions>, Record<string, unknown>]
> = [
  ['聖地種別', { sacredSiteTypes: ['shrine'] }, { sacredSiteType: { in: ['shrine'] } }],
  [
    '作品名',
    { workTitle: 'ヤマノススメ' },
    { workTitle: { contains: 'ヤマノススメ', mode: 'insensitive' } },
  ],
  ['聖地あり', { hasSacredSites: true }, { mountainId: { not: null } }],
];

describe('MountainsRecommendationService', () => {
  type FindManyArgs = {
    where: Record<string, unknown>;
    take: number;
  };
  const findMany: jest.MockedFunction<(args: FindManyArgs) => Promise<(typeof candidate)[]>> =
    jest.fn();
  const extract: jest.MockedFunction<RecommendationConditionExtractorService['extract']> =
    jest.fn();
  const service = new MountainsRecommendationService(
    { mountain: { findMany } } as unknown as PrismaService,
    { extract } as unknown as RecommendationConditionExtractorService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('登録済みDB値だけで最大5件の推薦結果と関連聖地を返す', async () => {
    extract.mockResolvedValue({
      ...baseConditions,
      area: '東京都',
      dayTrip: true,
      publicTransport: 'required',
      features: ['autumn_leaves'],
      sacredSiteTypes: ['anime'],
      workTitle: 'ヤマノススメ',
      hasSacredSites: true,
    });
    findMany.mockResolvedValue([candidate]);

    const result = await service.recommend({ query: '東京の日帰りアニメ聖地', limit: 5 });

    expect(findMany).toHaveBeenCalledTimes(1);
    const args = findMany.mock.calls[0][0];
    expect(args.take).toBe(5);
    expect(args.where).toMatchObject({
      prefecture: { contains: '東京都', mode: 'insensitive' },
      sacredSites: {
        some: {
          mountainId: { not: null },
          sacredSiteType: { in: ['anime'] },
          workTitle: { contains: 'ヤマノススメ', mode: 'insensitive' },
        },
      },
    });
    expect(result.recommendations).toHaveLength(1);
    expect(result.recommendations[0]).toMatchObject({
      mountainName: '高尾山',
      facts: {
        roundTripMinutes: 240,
        publicTransportAccess: 'good',
      },
      sacredPlaces: [
        {
          type: 'anime',
          workTitle: 'ヤマノススメ Next Summit',
          officialReferences: [{ sourceType: 'anime_official' }],
        },
      ],
    });
    expect(result.recommendations[0].reason).toContain('登録済みの構造化情報');
  });

  it.each(sacredConditionCases)(
    '%s条件を説明文ではなく構造化列へ変換する',
    async (_name, conditionsPatch, expected) => {
      extract.mockResolvedValue({ ...baseConditions, ...conditionsPatch });
      findMany.mockResolvedValue([candidate]);

      await service.recommend({ query: '条件検索' });

      const call = findMany.mock.calls[0][0];
      const sacredSites = call.where.sacredSites as { some: unknown };
      expect(sacredSites.some).toMatchObject(expected);
    },
  );

  it.each([
    ['九州', ['福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県']],
    ['東北地方', ['青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県']],
  ])('%sを構成都道府県のOR検索へ展開する', async (area, prefectures) => {
    extract.mockResolvedValue({ ...baseConditions, area });
    findMany.mockResolvedValue([]);

    await service.recommend({ query: `${area}の山` });

    expect(findMany.mock.calls[0][0].where).toMatchObject({
      OR: prefectures.map((prefecture) => ({
        prefecture: { contains: prefecture, mode: 'insensitive' },
      })),
    });
  });

  it('静岡県を複数都道府県表記を含む山へ部分一致検索する', async () => {
    extract.mockResolvedValue({ ...baseConditions, area: '静岡県' });
    findMany.mockResolvedValue([]);

    await service.recommend({ query: '静岡県' });

    expect(findMany.mock.calls[0][0].where).toMatchObject({
      prefecture: { contains: '静岡県', mode: 'insensitive' },
    });
  });

  it('聖地なしは山に紐づく聖地がない条件とし、独立聖地を結合しない', async () => {
    extract.mockResolvedValue({ ...baseConditions, hasSacredSites: false });
    findMany.mockResolvedValue([candidate]);

    await service.recommend({ query: '聖地のない山' });

    expect(findMany.mock.calls[0][0].where).toMatchObject({
      sacredSites: { none: { mountainId: { not: null } } },
    });
  });

  it('0件でも条件を緩和せず、通常検索フォールバックを返す', async () => {
    extract.mockResolvedValue({ ...baseConditions, features: ['scenic_view'] });
    findMany.mockResolvedValue([]);

    const result = await service.recommend({ query: '展望の山' });

    expect(findMany).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({
      recommendations: [],
      fallback: { useNormalSearch: true, reason: 'NO_MATCHES' },
    });
  });

  it('条件不足ではDBを検索せず通常検索へフォールバックする', async () => {
    extract.mockResolvedValue(baseConditions);

    const result = await service.recommend({ query: 'おすすめ' });

    expect(findMany).not.toHaveBeenCalled();
    expect(result.fallback?.reason).toBe('CONDITIONS_INSUFFICIENT');
  });

  it.each([
    [new Error('OpenAI API error'), 'AI_SERVICE_UNAVAILABLE'],
    [new Error('LLM呼び出しがタイムアウトしました(30000ms)'), 'AI_TIMEOUT'],
  ])('LLM障害を200相当の安全な通常検索フォールバックへ変換する', async (error, reason) => {
    extract.mockRejectedValue(error);

    const result = await service.recommend({ query: '紅葉の山' });

    expect(findMany).not.toHaveBeenCalled();
    expect(result.fallback?.reason).toBe(reason);
  });
});
