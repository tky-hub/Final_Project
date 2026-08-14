import { LlmService } from '../../ai/llm/llm.service';
import { RecommendationConditionExtractorService } from './recommendation-condition-extractor.service';

describe('RecommendationConditionExtractorService', () => {
  it('LLMへJSON Schemaを指定し、条件抽出だけを1回依頼する', async () => {
    const response = JSON.stringify({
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
    });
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
});
