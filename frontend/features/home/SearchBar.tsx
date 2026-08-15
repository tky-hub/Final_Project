// frontend/features/home/SearchBar.tsx
'use client';

import { useHomeFilter } from '@/features/home/HomeFilterProvider';
import { Search } from 'lucide-react';

export function SearchBar() {
  const { keyword, setKeyword, search, isLoading } = useHomeFilter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    search();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-center justify-center gap-2 px-3 py-3 sm:px-4"
    >
      <input
        type="text"
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        placeholder="聖地名・都道府県・山名などで検索"
        className="border-gray-scale bg-gray-light text-txt-main placeholder:text-txt-main/50 focus:border-txt-main min-w-0 flex-1 rounded-full border px-3 py-2.5 text-sm focus:outline-none sm:px-4"
      />
      <button
        type="submit"
        disabled={isLoading}
        aria-label="検索"
        className="bg-secondary text-txt-sub flex size-11 shrink-0 items-center justify-center rounded-full disabled:opacity-50"
      >
        <Search size={18} />
      </button>
    </form>
  );
}
