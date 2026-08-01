// frontend/lib/announcements/priority.ts

import type { Announcement } from '@/types/announcement';

/**
 * お知らせの並び替えロジック
 *
 * 【重要】ここで扱う announcements は通行止め・火災等の
 * 「現地に行けなくなる」系の情報のみが登録される想定のため、
 * 「安全情報かどうか」でグループ分けする必要はない（すべて安全関連情報）。
 * よって公開日時（publishedAt）が新しい順に並べるだけのシンプルな実装とする。
 *
 * 引数の配列は破壊せず、新しい配列を返す。
 */
export function sortAnnouncementsByPublishedAt(announcements: Announcement[]): Announcement[] {
  return [...announcements].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  );
}
