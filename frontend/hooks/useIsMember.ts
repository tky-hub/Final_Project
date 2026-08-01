// frontend/hooks/useIsMember.ts
'use client';

import { authClient } from '@/lib/auth-client';

/**
 * ログイン中（会員）かどうかを判定するフック。
 * セッションが存在すれば会員、存在しなければゲストとして扱う。
 */
export function useIsMember(): boolean {
  const { data: session } = authClient.useSession();
  return Boolean(session);
}
