// frontend/hooks/useAnnouncements.ts
'use client';

import { sortAnnouncementsByPublishedAt } from '@/lib/announcements/priority';
import { fetchAnnouncements } from '@/lib/api/announcements';
import type { Announcement } from '@/types/announcement';
import { useEffect, useState } from 'react';

interface UseAnnouncementsResult {
  announcements: Announcement[];
  isLoading: boolean;
  error: string | null;
}

/**
 * お知らせ一覧を取得し、公開日時の新しい順に並び替えて返すフック。
 * 検索・カテゴリー絞り込み（useHomeFilter）とは独立して取得する
 * （お知らせはフィルタ条件に依存しないため）。
 */
export function useAnnouncements(): UseAnnouncementsResult {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await fetchAnnouncements();
        if (isMounted) {
          setAnnouncements(sortAnnouncementsByPublishedAt(data));
        }
      } catch (e) {
        if (isMounted) {
          setError(e instanceof Error ? e.message : 'お知らせの取得に失敗しました');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => {
      isMounted = false;
    };
  }, []);

  return { announcements, isLoading, error };
}
