// frontend/hooks/useSacredPlaceDetail.ts
'use client';

import { fetchSacredPlaceDetail } from '@/lib/api/sacred-places';
import type { SacredPlaceDetail } from '@/types/sacred-place-detail';
import { useEffect, useState } from 'react';

interface UseSacredPlaceDetailResult {
  detail: SacredPlaceDetail | null;
  isLoading: boolean;
  errorMessage: string | null;
}

/**
 * 聖地情報詳細ページ用のデータを取得するフック。
 *
 * 実APIだけをデータソースとし、失敗時は画面で扱えるエラー状態を返す。
 */
export function useSacredPlaceDetail(id: string): UseSacredPlaceDetailResult {
  const [detail, setDetail] = useState<SacredPlaceDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      setIsLoading(true);
      setErrorMessage(null);
      setDetail(null);

      try {
        const result = await fetchSacredPlaceDetail(id);
        if (ignore) return;
        setDetail(result);
      } catch (error) {
        if (ignore) return;
        setErrorMessage(
          error instanceof Error ? error.message : '聖地情報の詳細取得に失敗しました。',
        );
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    void load();

    return () => {
      ignore = true;
    };
  }, [id]);

  return { detail, isLoading, errorMessage };
}
