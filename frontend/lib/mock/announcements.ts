// frontend/lib/mock/announcements.ts

import type { Announcement } from '@/types/announcement';

/**
 * モックデータ。バックエンドAPI（GET /api/announcements）実装までの間、画面確認用に使用する。
 * title は場所（mountainIdに紐づく地名）、content はその場所で起きている内容を短い一言で表す。
 * 詳細は含めず、sourceUrl（出典元の詳細ページ）へのリンクで確認してもらう想定。
 */
export const mockAnnouncements: Announcement[] = [
  {
    id: 'ann-001',
    title: '成田山',
    content: '火災',
    mountainId: 'mountain-narita',
    publishedAt: '2026-07-20T09:00:00Z',
    source: '気象庁HPより引用',
    sourceUrl: 'https://www.jma.go.jp/',
  },
  {
    id: 'ann-002',
    title: '○○山',
    content: '通行止め',
    mountainId: 'mountain-oo',
    publishedAt: '2026-07-19T08:00:00Z',
    source: '国土交通省HPより引用',
    sourceUrl: 'https://www.mlit.go.jp/',
  },
  {
    id: 'ann-003',
    title: '○○川',
    content: '増水',
    mountainId: null,
    publishedAt: '2026-07-17T07:00:00Z',
    source: '○○県HPより引用',
    sourceUrl: 'https://example.pref.jp/',
  },
];

/** 動作確認用: お知らせ0件時のモックデータ */
export const mockEmptyAnnouncements: Announcement[] = [];
