'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LoadingState } from '@/components/mypage/AsyncState';
import { authClient } from '@/lib/auth-client';
import type { MypageSessionUser } from '@/types/mypage';

export function AuthGuard({
  children,
  nextPath = '/mypage',
}: {
  children: React.ReactNode;
  nextPath?: string;
}) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as MypageSessionUser | undefined;

  useEffect(() => {
    if (isPending) return;

    if (!session) {
      router.replace(`/sign-in?next=${encodeURIComponent(nextPath)}`);
      return;
    }

    if (user?.status === 'withdrawn') {
      router.replace('/account-unavailable');
    }
  }, [isPending, nextPath, router, session, user?.status]);

  if (isPending) {
    return <LoadingState title="ログイン状態を確認しています" />;
  }

  if (!session || user?.status === 'withdrawn') {
    return <LoadingState title="画面を切り替えています" />;
  }

  return children;
}
