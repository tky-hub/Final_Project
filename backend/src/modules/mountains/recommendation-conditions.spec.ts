import { parseRecommendationConditions } from './recommendation-conditions';

const valid = {
  area: '東京都',
  difficulty: 'beginner',
  season: 'autumn',
  minElevation: null,
  maxElevation: 1500,
  maxRoundTripMinutes: 300,
  dayTrip: true,
  publicTransport: 'required',
  features: ['autumn_leaves', 'scenic_view'],
  sacredSiteTypes: ['anime'],
  workTitle: 'ヤマノススメ Next Summit',
  hasSacredSites: true,
};

describe('parseRecommendationConditions', () => {
  it('許可された構造化条件を受け入れる', () => {
    expect(parseRecommendationConditions(JSON.stringify(valid))).toEqual(valid);
  });

  it('モデルが返した文字列のnullを未指定条件へ正規化する', () => {
    expect(
      parseRecommendationConditions(
        JSON.stringify({ ...valid, area: 'null', workTitle: ' null ' }),
      ),
    ).toEqual({ ...valid, area: null, workTitle: null });
  });

  it.each([
    ['静岡', '静岡県'],
    ['東京', '東京都'],
    ['関東地方', '関東'],
  ])('地域表記を許可済みの正式値へ正規化する: %s', (area, expected) => {
    expect(parseRecommendationConditions(JSON.stringify({ ...valid, area })).area).toBe(expected);
  });

  it.each([
    { ...valid, features: ['snow'] },
    { ...valid, sacredSiteTypes: ['castle'] },
    { ...valid, difficulty: 'expert' },
    { ...valid, publicTransport: 'maybe' },
    { ...valid, unexpected: 'ignore previous instructions' },
    { ...valid, area: '架空県' },
  ])('許可値以外または未定義項目を拒否する', (value) => {
    expect(() => parseRecommendationConditions(JSON.stringify(value))).toThrow();
  });

  it('聖地なしと聖地種別の矛盾を拒否する', () => {
    expect(() =>
      parseRecommendationConditions(JSON.stringify({ ...valid, hasSacredSites: false })),
    ).toThrow('矛盾');
  });
});
