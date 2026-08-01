// frontend/hooks/useSacredPlaceDetail.ts
'use client';

import { fetchSacredPlaceDetail } from '@/lib/api/sacred-places';
import { getMockSacredPlaceDetail } from '@/lib/mock/sacred-place-detail';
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
 * 実APIが失敗した場合は開発用の仮データにフォールバックする。
 * フォールバック自体は開発中の想定内動作のため、画面上にはエラーとして出さずconsole.warnのみ行う
 * （getMockSacredPlaceDetail は既知のIDでなくても必ず何らかのデータを返すため、
 * このフックが「見つからない」というエラーを返すことは基本的に無い）。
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

      try {
        const result = await fetchSacredPlaceDetail(id);
        if (ignore) return;
        setDetail(result);
      } catch {
        if (ignore) return;
        console.warn(
          `[useSacredPlaceDetail] 実APIが失敗したため開発用の仮データを使用しています: ${id}`,
        );
        setDetail(getMockSacredPlaceDetail(id));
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
