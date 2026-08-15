import type { Announcement } from '@/types/announcement';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export async function fetchAnnouncements(signal?: AbortSignal): Promise<Announcement[]> {
  const response = await fetch(`${API_BASE_URL}/api/announcements`, {
    credentials: 'include',
    cache: 'no-store',
    signal,
  });

  if (!response.ok) {
    throw new Error('お知らせの取得に失敗しました。');
  }

  return (await response.json()) as Announcement[];
}
