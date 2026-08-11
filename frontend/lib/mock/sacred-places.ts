// frontend/lib/mock/sacred-places.ts

import type { SacredPlaceSummary } from '@/types/sacred-place';

// モック画像。外部ドメイン通信・next.config設定変更を不要にするためSVGのdata URIで生成する。
function mockPhoto(label: string, color: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360">
    <rect width="100%" height="100%" fill="${color}" />
    <text x="50%" y="50%" font-size="28" fill="#ffffff" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif">${label}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * 動作確認用の仮データ（GET /api/sacred-places/:id 実装完了後に削除する）。
 * キーは MainMap.tsx の DEV_MOCK_PINS と揃えている。
 */
const DEV_MOCK_SACRED_PLACE_DATA: Record<string, Omit<SacredPlaceSummary, 'mountainId'>> = {
  'dev-mock-tokyo': {
    id: 'dev-mock-tokyo',
    name: '確認用ピン（東京駅）',
    prefecture: '東京都',
    photoUrl: mockPhoto('東京駅', '#8b8579'),
    description: '動作確認用のダミーデータです。',
    latestPost: { id: 'post-dev-001', publishedAt: '2026-07-24T10:00:00Z' },
    isSeed: true,
  },
  'dev-mock-onamiike': {
    id: 'dev-mock-onamiike',
    name: '確認用ピン（大浪池）',
    prefecture: '鹿児島県',
    photoUrl: mockPhoto('大浪池', '#0f6b54'),
    description: '動作確認用のダミーデータです。',
    latestPost: null,
    isSeed: true,
  },
  'dev-mock-akiyoshidai': {
    id: 'dev-mock-akiyoshidai',
    name: '確認用ピン（秋吉台）',
    prefecture: '山口県',
    photoUrl: mockPhoto('秋吉台', '#e88b6e'),
    description: '動作確認用のダミーデータです。',
    latestPost: { id: 'post-dev-002', publishedAt: '2026-07-20T09:00:00Z' },
    isSeed: true,
  },
  'dev-mock-shirayama': {
    id: 'dev-mock-shirayama',
    name: '確認用ピン（白山国立公園）',
    prefecture: '石川県',
    photoUrl: mockPhoto('白山国立公園', '#8b8579'),
    description: '動作確認用のダミーデータです。',
    latestPost: null,
    isSeed: true,
  },
  'dev-mock-hirosakijyo': {
    id: 'dev-mock-hirosakijyo',
    name: '確認用ピン（弘前城）',
    prefecture: '青森県',
    photoUrl: mockPhoto('弘前城', '#0f6b54'),
    description: '動作確認用のダミーデータです。',
    latestPost: { id: 'post-dev-003', publishedAt: '2026-07-18T09:00:00Z' },
    isSeed: true,
  },
  'dev-mock-iwahashi': {
    id: 'dev-mock-iwahashi',
    name: '確認用ピン（岩橋山）',
    prefecture: '奈良県',
    photoUrl: mockPhoto('岩橋山', '#e88b6e'),
    description: '動作確認用のダミーデータです。',
    latestPost: null,
    isSeed: true,
  },
  'dev-mock-daisetsuzan': {
    id: 'dev-mock-daisetsuzan',
    name: '確認用ピン（大雪山公園）',
    prefecture: '北海道',
    photoUrl: mockPhoto('大雪山公園', '#8b8579'),
    description: '動作確認用のダミーデータです。',
    latestPost: { id: 'post-dev-004', publishedAt: '2026-07-15T09:00:00Z' },
    isSeed: true,
  },
  'dev-mock-fuji': {
    id: 'dev-mock-fuji',
    name: '確認用ピン（富士山）',
    prefecture: '静岡県',
    photoUrl: mockPhoto('富士山', '#0f6b54'),
    description: '動作確認用のダミーデータです。',
    latestPost: { id: 'post-dev-005', publishedAt: '2026-07-22T09:00:00Z' },
    isSeed: true,
  },
  'dev-mock-tsukuba': {
    id: 'dev-mock-tsukuba',
    name: '確認用ピン（筑波山）',
    prefecture: '茨城県',
    photoUrl: mockPhoto('筑波山', '#e88b6e'),
    description: '動作確認用のダミーデータです。',
    latestPost: null,
    isSeed: true,
  },
  'dev-mock-takao': {
    id: 'dev-mock-takao',
    name: '確認用ピン（高尾山）',
    prefecture: '東京都',
    photoUrl: mockPhoto('高尾山', '#8b8579'),
    description: '動作確認用のダミーデータです。',
    latestPost: { id: 'post-dev-006', publishedAt: '2026-07-19T09:00:00Z' },
    isSeed: true,
  },
  'dev-mock-ibuki': {
    id: 'dev-mock-ibuki',
    name: '確認用ピン（伊吹山）',
    prefecture: '滋賀県',
    photoUrl: mockPhoto('伊吹山', '#0f6b54'),
    description: '動作確認用のダミーデータです。',
    latestPost: null,
    isSeed: true,
  },
  'dev-mock-yashima': {
    id: 'dev-mock-yashima',
    name: '確認用ピン（屋島）',
    prefecture: '香川県',
    photoUrl: mockPhoto('屋島', '#e88b6e'),
    description: '動作確認用のダミーデータです。',
    latestPost: { id: 'post-dev-007', publishedAt: '2026-07-21T09:00:00Z' },
    isSeed: true,
  },
};

export const DEV_MOCK_SACRED_PLACES: Record<string, SacredPlaceSummary> = Object.fromEntries(
  Object.entries(DEV_MOCK_SACRED_PLACE_DATA).map(([id, place]) => [
    id,
    { ...place, mountainId: `mountain-${id}` },
  ]),
);
