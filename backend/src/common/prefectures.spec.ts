import {
  normalizePrefecture,
  normalizeRecommendationArea,
  PREFECTURES,
  resolvePrefectureArea,
} from './prefectures';

describe('prefectures', () => {
  it('47都道府県の正式名をすべて受け入れる', () => {
    expect(PREFECTURES).toHaveLength(47);
    expect(PREFECTURES.every((prefecture) => normalizePrefecture(prefecture) === prefecture)).toBe(
      true,
    );
  });

  it.each([
    ['静岡', '静岡県'],
    ['静岡県', '静岡県'],
    ['東京', '東京都'],
    ['京都', '京都府'],
    ['大阪', '大阪府'],
    ['北海道', '北海道'],
  ])('%sを正式な都道府県名へ正規化する', (input, expected) => {
    expect(normalizePrefecture(input)).toBe(expected);
  });

  it('未定義の地域名を都道府県として扱わない', () => {
    expect(normalizePrefecture('架空県')).toBeNull();
    expect(normalizeRecommendationArea('架空地方')).toBeNull();
  });

  it.each([
    ['静岡県', null, '静岡県'],
    ['静岡でおすすめの山', null, '静岡県'],
    ['東京から公共交通で行ける山', null, null],
    ['初心者向けの山', '静岡', '静岡県'],
    ['関東で日帰りできる山', '関東地方', '関東'],
  ])('入力とモデル値から所在地だけを解決する: %s', (query, modelArea, expected) => {
    expect(resolvePrefectureArea(query, modelArea)).toBe(expected);
  });
});
