// frontend/lib/api/categories.ts
import type { Category } from '@/types/category';

// TODO: カテゴリーの分類軸がバックエンド側で確定していないため、現時点ではモックで対応する。
// バックエンドの GET /api/categories が実装され次第、下の fetch 呼び出しに差し替える。
const MOCK_CATEGORIES: Category[] = [
  { id: 'anime-movie', name: 'アニメ・映画', sortOrder: 1 },
  { id: 'history-battlefield', name: '歴史・合戦場', sortOrder: 2 },
  { id: 'sacred-mountain', name: '霊山・信仰', sortOrder: 3 },
  { id: 'other', name: 'その他', sortOrder: 4 },
];

export async function fetchCategories(): Promise<Category[]> {
  // 実API実装後は以下に差し替え：
  // const res = await fetch('/api/categories');
  // if (!res.ok) throw new Error('カテゴリーの取得に失敗しました');
  // return res.json();

  return Promise.resolve(MOCK_CATEGORIES);
}
