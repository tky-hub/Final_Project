// frontend/features/home/CategoryFilter.tsx
'use client';

import { useHomeFilter } from '@/features/home/HomeFilterProvider';
import { useEffect, useRef } from 'react';

const CATEGORY_STYLES = [
  {
    selected: 'border-momiji bg-white text-momiji',
    normal:
      'border-momiji/80 bg-momiji/80 text-white hover:bg-momiji/60 [text-shadow:0_1px_1px_rgba(74,52,40,0.6)]',
  },
  {
    selected: 'border-[#e8a94f] bg-white text-[#e8a94f]',
    normal:
      'border-accent/80 bg-[#e8a94f]/80 text-white hover:bg-[#e8a94f]/60 [text-shadow:0_1px_1px_rgba(74,52,40,0.6)]',
  },
  {
    selected: 'border-secondary/70 bg-white text-secondary/70',
    normal:
      'border-secondary/40 bg-secondary/50 text-white hover:bg-secondary/30 [text-shadow:0_1px_1px_rgba(74,52,40,0.6)]',
  },
  {
    selected: 'border-iwa bg-white text-iwa',
    normal:
      'border-iwa/60 bg-iwa/60 text-white hover:bg-iwa/50 [text-shadow:0_1px_1px_rgba(74,52,40,0.6)]',
  },
] as const;

export function CategoryFilter() {
  const { categories, categoriesErrorMessage, selectedCategoryId, selectCategory } =
    useHomeFilter();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selectedCategoryId) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        selectCategory(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [selectedCategoryId, selectCategory]);

  if (categoriesErrorMessage) {
    return (
      <p role="alert" className="text-txt-main/80 px-4 pb-3 text-center text-sm">
        {categoriesErrorMessage}
      </p>
    );
  }

  if (categories.length === 0) return null;

  return (
    <div
      ref={containerRef}
      className="grid grid-cols-2 justify-items-center gap-2 px-4 pb-3 md:flex md:justify-center"
    >
      {categories.map((category, index) => {
        const isSelected = selectedCategoryId === category.id;
        const style = CATEGORY_STYLES[index % CATEGORY_STYLES.length];

        return (
          <button
            key={category.id}
            type="button"
            onClick={() => selectCategory(isSelected ? null : category.id)}
            className={`text-md font-zen-antiques w-full truncate rounded-full border px-3 py-1.5 font-medium shadow-[0_1px_3px_rgba(74,52,40,0.15)] transition-colors lg:w-40 ${
              isSelected ? style.selected : style.normal
            }`}
          >
            {category.name}
          </button>
        );
      })}
    </div>
  );
}
