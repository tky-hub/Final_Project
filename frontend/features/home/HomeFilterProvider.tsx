// frontend/features/home/HomeFilterProvider.tsx
'use client';

import { fetchCategories } from '@/lib/api/categories';
import { fetchMapPins } from '@/lib/api/map-pins';
import type { Category } from '@/types/category';
import type { MapPin } from '@/types/map-pin';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

type HomeFilterContextValue = {
  keyword: string;
  appliedKeyword: string;
  setKeyword: (value: string) => void;
  categories: Category[];
  categoriesErrorMessage: string | null;
  selectedCategoryId: string | null;
  selectCategory: (categoryId: string | null) => void;
  places: MapPin[];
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
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesErrorMessage, setCategoriesErrorMessage] = useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [places, setPlaces] = useState<MapPin[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [highlightedPlaceIds, setHighlightedPlaceIds] = useState<string[]>([]);
  const searchSequence = useRef(0);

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
    const requestId = ++searchSequence.current;

    fetchMapPins()
      .then((result) => {
        if (requestId !== searchSequence.current) return;
        setPlaces(result);
        setErrorMessage(result.length === 0 ? '該当する山・聖地が見つかりません。' : null);
      })
      .catch(() => {
        if (requestId !== searchSequence.current) return;
        setErrorMessage('検索中にエラーが発生しました。\n時間をおいて再度お試しください。');
        setPlaces([]);
      })
      .finally(() => {
        if (requestId !== searchSequence.current) return;
        setIsLoading(false);
      });

    return () => {
      searchSequence.current += 1;
    };
  }, []);

  const runSearch = useCallback(async (nextKeyword: string, nextCategoryId: string | null) => {
    const requestId = ++searchSequence.current;
    setAppliedKeyword(nextKeyword);
    setIsLoading(true);
    setErrorMessage(null);
    setPlaces([]);
    try {
      const result = await fetchMapPins({
        keyword: nextKeyword || undefined,
        category: nextCategoryId || undefined,
      });
      if (requestId !== searchSequence.current) return;
      setPlaces(result);
      if (result.length === 0) {
        setErrorMessage('該当する山・聖地が見つかりません。');
      }
    } catch {
      if (requestId !== searchSequence.current) return;
      setErrorMessage('検索中にエラーが発生しました。\n時間をおいて再度お試しください。');
      setPlaces([]);
    } finally {
      if (requestId === searchSequence.current) setIsLoading(false);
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
    appliedKeyword,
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
