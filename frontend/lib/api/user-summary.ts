// frontend/lib/api/user-summary.ts
import type { UserSummary } from '@/types/user-summary';

// userId未指定時は、セッション（Cookie）から自分自身のサマリーを取得する想定。
// #26（ログイン必須制御・認証状態判定）が未実装のため、現時点ではセッション連携は未検証。
export async function fetchUserSummary(userId?: string): Promise<UserSummary> {
  const query = new URLSearchParams();
  if (userId) query.set('userId', userId);
  const queryString = query.toString();
  const url = `/mypage/summary${queryString ? `?${queryString}` : ''}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('ユーザー情報を取得できませんでした');
  }
  return res.json();
}
