// frontend/lib/api/announcements.ts

import { mockAnnouncements } from '@/lib/mock/announcements';
import type { Announcement } from '@/types/announcement';
// import { mockAnnouncements, mockEmptyAnnouncements } from './announcements.mockData';

/**
 * GET /api/announcements のフロント側呼び出しラッパー。
 *
 * 参照: api-design.md
 *   - 4-4 お知らせ（announcements）: GET /api/announcements（お知らせ一覧取得）
 *   - 5章 共通仕様: ページネーションは `?page=1&limit=20` 形式、
 *     エラーレスポンスは `{ error: { code, message, details } }` 形式
 *
 * 現状バックエンドAPIが未実装のため、モックデータ（announcements.mockData.ts）を返す。
 * 実装後は下記のコメントアウト部分を有効化し、モック部分を削除するだけで差し替え可能。
 */
export async function fetchAnnouncements({
  page = 1,
  limit = 20,
}: { page?: number; limit?: number } = {}): Promise<Announcement[]> {
  // ================= 実API連携時はここを有効化 =================
  //
  // const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  // const res = await fetch(
  //   `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/announcements?${params.toString()}`,
  //   {
  //     // お知らせは安全関連速報を含むため、原則キャッシュせず都度取得する想定
  //     cache: 'no-store',
  //     headers: {
  //       // Better Auth標準のセッション/トークンをAuthorizationヘッダに付与する想定
  //       // （具体的なヘッダ形式は②担当とのすり合わせ後に確定。api-design.md 5章参照）
  //     },
  //   }
  // );
  //
  // if (!res.ok) {
  //   const body: ApiErrorResponse = await res.json().catch(() => null);
  //   throw new Error(body?.error?.message ?? `お知らせの取得に失敗しました (status: ${res.status})`);
  // }
  //
  // const data: Announcement[] = await res.json();
  // return data;
  //
  // ==============================================================

  // ---- ここから下はモック実装（本番APIができ次第削除） ----
  void page;
  void limit;
  // ネットワーク遅延を疑似的に再現（ローディング状態の確認用）
  await new Promise((resolve) => setTimeout(resolve, 200));
  return mockAnnouncements;
  // ↓お知らせ0件の時の確認用
  // return mockEmptyAnnouncements;
  // ---- モック実装ここまで ----
}
