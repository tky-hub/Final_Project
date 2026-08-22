import { LlmService } from '../../ai/llm/llm.service';
import { RecommendationConditionExtractorService } from './recommendation-condition-extractor.service';

describe('RecommendationConditionExtractorService', () => {
  const baseResponse = {
    area: null,
    difficulty: null,
    season: 'autumn',
    minElevation: null,
    maxElevation: null,
    maxRoundTripMinutes: null,
    dayTrip: null,
    publicTransport: null,
    features: ['autumn_leaves'],
    sacredSiteTypes: [],
    workTitle: null,
    hasSacredSites: null,
  };

  it('LLMへJSON Schemaを指定し、条件抽出だけを1回依頼する', async () => {
    const response = JSON.stringify(baseResponse);
    const callLLM: jest.MockedFunction<LlmService['callLLM']> = jest.fn();
    callLLM.mockResolvedValue(response);
    const service = new RecommendationConditionExtractorService({
      callLLM,
    } as unknown as LlmService);

    await expect(service.extract('秋に紅葉を見たい')).resolves.toMatchObject({ season: 'autumn' });
    expect(callLLM).toHaveBeenCalledTimes(1);
    const [prompt, system, options] = callLLM.mock.calls[0];
    expect(prompt).toBe('秋に紅葉を見たい');
    expect(system).toContain('条件抽出器');
    expect(options?.responseSchema?.name).toBe('mountain_recommendation_conditions');
    expect(options?.reasoningEffort).toBe('minimal');
    expect(options?.maxTokens).toBe(2000);
  });

  it('入力にない公共交通・聖地条件をLLMが推測しても採用しない', async () => {
    const callLLM: jest.MockedFunction<LlmService['callLLM']> = jest.fn().mockResolvedValue(
      JSON.stringify({
        ...baseResponse,
        publicTransport: 'required',
        sacredSiteTypes: ['anime'],
        workTitle: '架空作品',
        hasSacredSites: true,
      }),
    );
    const service = new RecommendationConditionExtractorService({
      callLLM,
    } as unknown as LlmService);

    await expect(service.extract('北海道で夏に日帰りできる山')).resolves.toMatchObject({
      publicTransport: null,
      sacredSiteTypes: [],
      workTitle: null,
      hasSacredSites: null,
    });
    await expect(service.extract('北海道へ電車とバスで行ける山')).resolves.toMatchObject({
      publicTransport: 'required',
    });
  });

  it.each([
    ['東京にある山', null, '東京都'],
    ['静岡県', null, '静岡県'],
    ['静岡でおすすめの山', null, '静岡県'],
    ['京都の初心者向けの山', null, '京都府'],
    ['東京', null, '東京都'],
    ['東京から公共交通で行ける山', null, null],
    ['初心者向けの山', '東京', '東京都'],
    ['関東で日帰りできる山', '関東', '関東'],
  ])('所在地表現から都道府県を補完・正規化する: %s', async (query, modelArea, expected) => {
    const callLLM: jest.MockedFunction<LlmService['callLLM']> = jest
      .fn()
      .mockResolvedValue(JSON.stringify({ ...baseResponse, area: modelArea }));
    const service = new RecommendationConditionExtractorService({
      callLLM,
    } as unknown as LlmService);

    await expect(service.extract(query)).resolves.toMatchObject({ area: expected });
  });

  it('モデルが未定義の地域を返した場合は安全に拒否する', async () => {
    const callLLM: jest.MockedFunction<LlmService['callLLM']> = jest
      .fn()
      .mockResolvedValue(JSON.stringify({ ...baseResponse, area: '架空県' }));
    const service = new RecommendationConditionExtractorService({
      callLLM,
    } as unknown as LlmService);

    await expect(service.extract('おすすめの山')).rejects.toThrow('地域条件');
  });
});
