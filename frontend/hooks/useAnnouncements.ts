'use client';

import { fetchAnnouncements } from '@/lib/api/announcements';
import type { Announcement } from '@/types/announcement';
import { useEffect, useState } from 'react';

export function useAnnouncements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        setAnnouncements(await fetchAnnouncements(controller.signal));
      } catch (error) {
        if (controller.signal.aborted) return;
        setErrorMessage(error instanceof Error ? error.message : 'お知らせの取得に失敗しました。');
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, []);

  return { announcements, isLoading, errorMessage };
}
