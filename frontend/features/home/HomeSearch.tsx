'use client';

import { AiRecommendationSearch } from '@/features/home/AiRecommendationSearch';
import { CategoryFilter } from '@/features/home/CategoryFilter';
import { useHomeFilter } from '@/features/home/HomeFilterProvider';
import { SearchBar } from '@/features/home/SearchBar';
import { SearchStatusMessage } from '@/features/home/SearchStatusMessage';
import { useState } from 'react';

type SearchMode = 'normal' | 'ai';

export function HomeSearch() {
  const [mode, setMode] = useState<SearchMode>('normal');
  const { setKeyword, clearHighlightedPlaces } = useHomeFilter();

  const selectMode = (nextMode: SearchMode, fallbackKeyword?: string) => {
    if (fallbackKeyword !== undefined) setKeyword(fallbackKeyword);
    clearHighlightedPlaces();
    setMode(nextMode);
  };

  return (
    <section aria-labelledby="home-search-heading" className="rounded-2xl bg-white shadow-sm">
      <h2 id="home-search-heading" className="sr-only">
        山・聖地を探す
      </h2>
      <div className="bg-gray-light grid grid-cols-2 gap-1 rounded-t-2xl p-1">
        <button
          type="button"
          aria-pressed={mode === 'normal'}
          onClick={() => selectMode('normal')}
          className={`min-h-11 rounded-xl px-2 py-2 text-xs leading-tight font-bold transition-colors sm:px-3 sm:text-sm ${
            mode === 'normal' ? 'text-secondary bg-white shadow-sm' : 'text-txt-main/65'
          }`}
        >
          名前・地域で検索
        </button>
        <button
          type="button"
          aria-pressed={mode === 'ai'}
          onClick={() => selectMode('ai')}
          className={`min-h-11 rounded-xl px-2 py-2 text-xs leading-tight font-bold transition-colors sm:px-3 sm:text-sm ${
            mode === 'ai' ? 'text-secondary bg-white shadow-sm' : 'text-txt-main/65'
          }`}
        >
          AIにおすすめを聞く
        </button>
      </div>

      {mode === 'normal' ? (
        <div className="pb-1">
          <SearchBar />
          <CategoryFilter />
          <SearchStatusMessage />
        </div>
      ) : (
        <AiRecommendationSearch onUseNormalSearch={(keyword) => selectMode('normal', keyword)} />
      )}
    </section>
  );
}
