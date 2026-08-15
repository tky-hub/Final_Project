// frontend/lib/api/categories.ts
import type { Category } from '@/types/category';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export async function fetchCategories(): Promise<Category[]> {
  const res = await fetch(`${API_BASE_URL}/api/categories`, {
    credentials: 'include',
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error('カテゴリーの取得に失敗しました。');
  }
  return res.json();
}
