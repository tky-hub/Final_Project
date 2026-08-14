// frontend/features/home/HomeFilterProvider.tsx
'use client';

import { fetchCategories } from '@/lib/api/categories';
import { fetchSacredPlaces } from '@/lib/api/sacred-places';
import type { Category } from '@/types/category';
import type { SacredPlace } from '@/types/sacred-place';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';

type HomeFilterContextValue = {
  keyword: string;
  setKeyword: (value: string) => void;
  categories: Category[];
  categoriesErrorMessage: string | null;
  selectedCategoryId: string | null;
  selectCategory: (categoryId: string | null) => void;
  places: SacredPlace[];
  isLoading: boolean;
  errorMessage: string | null;
  search: () => void;
  highlightedPlaceIds: string[];
  highlightPlaces: (placeIds: string[]) => void;
  clearHighlightedPlaces: () => void;
};

const HomeFilterContext = createContext<HomeFilterContextValue | null>(null);

export function HomeFilterProvider({ children }: { children: ReactNode }) {
  const [keyword, setKeyword] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesErrorMessage, setCategoriesErrorMessage] = useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [places, setPlaces] = useState<SacredPlace[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [highlightedPlaceIds, setHighlightedPlaceIds] = useState<string[]>([]);

  useEffect(() => {
    fetchCategories()
      .then((result) => {
        setCategories(result);
        setCategoriesErrorMessage(null);
      })
      .catch(() => {
        setCategories([]);
        setCategoriesErrorMessage('カテゴリーの取得に失敗しました。');
      });
  }, []);

  useEffect(() => {
    let ignore = false;

    fetchSacredPlaces({})
      .then((result) => {
        if (ignore) return;
        setPlaces(result);
        setErrorMessage(result.length === 0 ? '該当する聖地が見つかりません。' : null);
      })
      .catch(() => {
        if (ignore) return;
        setErrorMessage('検索中にエラーが発生しました。\n時間をおいて再度お試しください。');
        setPlaces([]);
      })
      .finally(() => {
        if (ignore) return;
        setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const runSearch = useCallback(async (nextKeyword: string, nextCategoryId: string | null) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const result = await fetchSacredPlaces({
        keyword: nextKeyword || undefined,
        category: nextCategoryId || undefined,
      });
      setPlaces(result);
      if (result.length === 0) {
        setErrorMessage('該当する聖地が見つかりません。');
      }
    } catch {
      setErrorMessage('検索中にエラーが発生しました。\n時間をおいて再度お試しください。');
      setPlaces([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const search = useCallback(() => {
    setHighlightedPlaceIds([]);
    runSearch(keyword.trim(), selectedCategoryId);
  }, [keyword, selectedCategoryId, runSearch]);

  const selectCategory = useCallback(
    (categoryId: string | null) => {
      setHighlightedPlaceIds([]);
      setSelectedCategoryId(categoryId);
      runSearch(keyword.trim(), categoryId);
    },
    [keyword, runSearch],
  );

  const value: HomeFilterContextValue = {
    keyword,
    setKeyword,
    categories,
    categoriesErrorMessage,
    selectedCategoryId,
    selectCategory,
    places,
    isLoading,
    errorMessage,
    search,
    highlightedPlaceIds,
    highlightPlaces: setHighlightedPlaceIds,
    clearHighlightedPlaces: () => setHighlightedPlaceIds([]),
  };

  return <HomeFilterContext.Provider value={value}>{children}</HomeFilterContext.Provider>;
}

export function useHomeFilter() {
  const ctx = useContext(HomeFilterContext);
  if (!ctx) {
    throw new Error('useHomeFilter must be used within a HomeFilterProvider');
  }
  return ctx;
}
