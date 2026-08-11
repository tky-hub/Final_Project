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
    <form onSubmit={handleSubmit} className="flex items-center justify-center gap-2 px-4 py-3">
      <input
        type="text"
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        placeholder="聖地名・都道府県・山名などで検索"
        className="border-gray-scale bg-gray-light text-txt-main placeholder:text-txt-main/50 focus:border-txt-main flex-1 rounded-full border px-4 py-2 text-sm focus:outline-none"
      />
      <button
        type="submit"
        disabled={isLoading}
        aria-label="検索"
        className="bg-secondary text-txt-sub flex items-center justify-center rounded-full px-4 py-2 disabled:opacity-50"
      >
        <Search size={18} />
      </button>
    </form>
  );
}
