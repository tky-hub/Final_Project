export const PREFECTURES = [
  '北海道',
  '青森県',
  '岩手県',
  '宮城県',
  '秋田県',
  '山形県',
  '福島県',
  '茨城県',
  '栃木県',
  '群馬県',
  '埼玉県',
  '千葉県',
  '東京都',
  '神奈川県',
  '新潟県',
  '富山県',
  '石川県',
  '福井県',
  '山梨県',
  '長野県',
  '岐阜県',
  '静岡県',
  '愛知県',
  '三重県',
  '滋賀県',
  '京都府',
  '大阪府',
  '兵庫県',
  '奈良県',
  '和歌山県',
  '鳥取県',
  '島根県',
  '岡山県',
  '広島県',
  '山口県',
  '徳島県',
  '香川県',
  '愛媛県',
  '高知県',
  '福岡県',
  '佐賀県',
  '長崎県',
  '熊本県',
  '大分県',
  '宮崎県',
  '鹿児島県',
  '沖縄県',
] as const;

export const REGION_PREFECTURES: Record<string, readonly string[]> = {
  北海道: ['北海道'],
  東北: ['青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県'],
  関東: ['茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県'],
  甲信越: ['山梨県', '長野県', '新潟県'],
  北陸: ['富山県', '石川県', '福井県'],
  東海: ['岐阜県', '静岡県', '愛知県', '三重県'],
  中部: ['新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県'],
  近畿: ['三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県'],
  関西: ['三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県'],
  中国: ['鳥取県', '島根県', '岡山県', '広島県', '山口県'],
  四国: ['徳島県', '香川県', '愛媛県', '高知県'],
  九州: ['福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県'],
};

export const RECOMMENDATION_AREAS = [...PREFECTURES, ...Object.keys(REGION_PREFECTURES)] as const;

const prefectureAliases = new Map<string, string>();
for (const prefecture of PREFECTURES) {
  prefectureAliases.set(prefecture, prefecture);
  prefectureAliases.set(prefecture.replace(/[都府県]$/, ''), prefecture);
}

export function normalizePrefecture(value: string): string | null {
  return prefectureAliases.get(value.trim()) ?? null;
}

export function normalizeRecommendationArea(value: string): string | null {
  const trimmed = value.trim().replace(/地方$/, '');
  return normalizePrefecture(trimmed) ?? (REGION_PREFECTURES[trimmed] ? trimmed : null);
}

export function resolvePrefectureArea(query: string, modelArea: string | null): string | null {
  const trimmedQuery = query.trim();
  const exactPrefecture = normalizePrefecture(trimmedQuery);
  if (exactPrefecture) return exactPrefecture;

  const explicitPrefecture = PREFECTURES.find((prefecture) => {
    const base = prefecture.replace(/[都府県]$/, '');
    const suffix = prefecture.slice(base.length);
    return new RegExp(`${base}(?:${suffix})?(?:にある|に所在する|の|で|周辺|付近|エリア)`).test(
      query,
    );
  });
  if (explicitPrefecture) return explicitPrefecture;

  return modelArea === null ? null : normalizeRecommendationArea(modelArea);
}
