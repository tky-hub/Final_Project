import type { Announcement } from '@/types/announcement';

export async function fetchAnnouncements(signal?: AbortSignal): Promise<Announcement[]> {
  const response = await fetch('/api/announcements', {
    cache: 'no-store',
    signal,
  });

  if (!response.ok) {
    throw new Error('お知らせの取得に失敗しました。');
  }

  return (await response.json()) as Announcement[];
}
