// frontend/lib/mock/sacred-place-detail.ts

import type { DailyWeather, PackingItem, SacredPlaceDetail } from '@/types/sacred-place-detail';

type MockSacredPlaceDetail = SacredPlaceDetail & {
  weather: DailyWeather[];
  communityUrl: string;
};

const WEATHER_PATTERNS: Array<{ label: string; icon: string }> = [
  { label: '晴れ', icon: '☀️' },
  { label: '晴れときどき曇り', icon: '🌤️' },
  { label: '曇り', icon: '☁️' },
  { label: '雨', icon: '🌧️' },
  { label: '雷雨', icon: '⛈️' },
];

const WIND_DIRECTIONS = ['北', '北東', '東', '南東', '南', '南西', '西', '北西'];

/**
 * 今日から7日分の天気モックデータを生成する。
 * seedにIDの文字列を使うことで、同じ聖地IDであれば毎回同じ並びのダミーデータを返す。
 */
export function generateMockWeather(seed: string): DailyWeather[] {
  const safeSeed = seed || 'unknown';
  const seedNumber = safeSeed.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const today = new Date();

  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today);
    date.setDate(today.getDate() + i);

    const pattern = WEATHER_PATTERNS[(seedNumber + i) % WEATHER_PATTERNS.length];
    const windDirection = WIND_DIRECTIONS[(seedNumber + i * 2) % WIND_DIRECTIONS.length];
    const tempMax = 22 + ((seedNumber + i * 3) % 10);
    const tempMin = tempMax - 8 - (i % 3);

    return {
      date: date.toISOString().slice(0, 10),
      weatherLabel: pattern.label,
      weatherIcon: pattern.icon,
      tempMax,
      tempMin,
      precipitationProbability: (seedNumber + i * 17) % 101,
      windSpeed: 1 + ((seedNumber + i * 5) % 8),
      windDirection,
    };
  });
}

/** あったほうが良い持ち物の動作確認用モック（山単位のため、どの聖地でも同じ内容） */
const MOCK_PACKING_LIST: PackingItem[] = [
  { equipmentName: '登山靴', requiredLevel: '必須' },
  { equipmentName: 'レインウェア', requiredLevel: '必須' },
  { equipmentName: '飲料水（1L以上）', requiredLevel: '必須' },
  { equipmentName: 'トレッキングポール', requiredLevel: '推奨' },
  { equipmentName: '防寒着', requiredLevel: '推奨' },
  { equipmentName: 'モバイルバッテリー', requiredLevel: 'あると便利' },
];

/**
 * 動作確認用の仮データ（GET /api/sacred-places/:id/detail 実装完了後に削除する）。
 * MainMap.tsx の DEV_MOCK_PINS と同じIDに、分かりやすい名前をつけたもの。
 */
const NAMED_MOCK_DETAILS: Record<string, MockSacredPlaceDetail> = Object.fromEntries(
  [
    ['dev-mock-tokyo', '確認用ピン（東京駅）'],
    ['dev-mock-onamiike', '確認用ピン（大浪池）'],
    ['dev-mock-akiyoshidai', '確認用ピン（秋吉台）'],
    ['dev-mock-shirayama', '確認用ピン（白山国立公園）'],
    ['dev-mock-hirosakijyo', '確認用ピン（弘前城）'],
    ['dev-mock-iwahashi', '確認用ピン（岩橋山）'],
    ['dev-mock-daisetsuzan', '確認用ピン（大雪山公園）'],
    ['dev-mock-fuji', '確認用ピン（富士山）'],
    ['dev-mock-tsukuba', '確認用ピン（筑波山）'],
    ['dev-mock-takao', '確認用ピン（高尾山）'],
    ['dev-mock-ibuki', '確認用ピン（伊吹山）'],
    ['dev-mock-yashima', '確認用ピン（屋島）'],
  ].map(([id, name]) => [
    id,
    {
      id,
      name,
      prefecture: '東京都',
      description:
        '動作確認用のダミー紹介文です。実際にはsacred_sites.description（AI生成済み）がここに表示されます。訪れる際の見どころや雰囲気を数文で紹介する想定です。',
      photoUrl: null,
      category: { id: 'mock-category', name: '動作確認用', sortOrder: 0 },
      annictWorkId: null,
      mountain: {
        id: `mountain-${id}`,
        name: '確認用の山',
        elevation: 0,
        difficulty: null,
        recommendedSeason: null,
      },
      weather: generateMockWeather(id),
      packingList: MOCK_PACKING_LIST,
      posts: [],
      communityUrl: '/community',
    } satisfies MockSacredPlaceDetail,
  ]),
);

/**
 * 聖地IDに対応する開発用の仮詳細データを返す。
 * 未知のIDでも「見つからない」として諦めず、そのID自体をseedにその場でデータを生成して返す。
 */
export function getMockSacredPlaceDetail(id: string): MockSacredPlaceDetail {
  const named = NAMED_MOCK_DETAILS[id];
  if (named) {
    return named;
  }

  return {
    id,
    name: `確認用ピン（${id}）`,
    prefecture: '東京都',
    description:
      '動作確認用のダミー紹介文です。実際にはsacred_sites.description（AI生成済み）がここに表示されます。',
    photoUrl: null,
    category: { id: 'mock-category', name: '動作確認用', sortOrder: 0 },
    annictWorkId: null,
    mountain: {
      id: `mountain-${id}`,
      name: '確認用の山',
      elevation: 0,
      difficulty: null,
      recommendedSeason: null,
    },
    weather: generateMockWeather(id),
    packingList: MOCK_PACKING_LIST,
    posts: [],
    communityUrl: '/community',
  };
}
