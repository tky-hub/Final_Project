// frontend/lib/api/categories.ts
import type { Category } from '@/types/category';

export async function fetchCategories(): Promise<Category[]> {
  const res = await fetch('/api/categories', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('カテゴリーの取得に失敗しました。');
  }
  return res.json();
}
