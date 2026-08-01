// frontend/hooks/useSacredPlaceSummary.ts
'use client';

import { fetchSacredPlaceSummary } from '@/lib/api/sacred-places';
import { DEV_MOCK_SACRED_PLACES } from '@/lib/mock/sacred-places';
import type { SacredPlaceSummary } from '@/types/sacred-place';
import { useEffect, useState } from 'react';

interface UseSacredPlaceSummaryResult {
  place: SacredPlaceSummary | null;
  isLoading: boolean;
  errorMessage: string | null;
}

/**
 * 指定した聖地IDのモーダル用サマリー情報を取得するフック。
 * 取得に失敗した場合は開発用の仮データ（DEV_MOCK_SACRED_PLACES）にフォールバックする
 * （MainMap.tsx の fetchMapPins 失敗時フォールバックと同じ考え方）。
 * idがnull（モーダル非表示中）の場合は取得を行わない。
 */
export function useSacredPlaceSummary(id: string | null): UseSacredPlaceSummaryResult {
  const [place, setPlace] = useState<SacredPlaceSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      return;
    }

    let ignore = false;

    async function load(placeId: string) {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const result = await fetchSacredPlaceSummary(placeId);
        if (ignore) return;
        setPlace(result);
      } catch {
        if (ignore) return;
        const mock = DEV_MOCK_SACRED_PLACES[placeId];
        if (mock) {
          setPlace(mock);
          setErrorMessage('聖地情報の取得に失敗しました（開発用の仮データを表示中）');
        } else {
          setPlace(null);
          setErrorMessage('聖地情報が見つかりませんでした');
        }
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    void load(id);

    return () => {
      ignore = true;
    };
  }, [id]);

  if (!id) {
    return { place: null, isLoading: false, errorMessage: null };
  }

  return { place, isLoading, errorMessage };
}
