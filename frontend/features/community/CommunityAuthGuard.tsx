'use client';

import { LoadingState } from '@/components/mypage/AsyncState';
import { authClient } from '@/lib/auth-client';
import type { MypageSessionUser } from '@/types/mypage';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

export function CommunityAuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as MypageSessionUser | undefined;

  useEffect(() => {
    if (isPending) return;
    if (!session) {
      const next = `${pathname}${window.location.search}`;
      window.location.replace(`/sign-in?next=${encodeURIComponent(next)}`);
    } else if (user?.status === 'withdrawn') {
      window.location.replace('/account-unavailable');
    }
  }, [isPending, pathname, session, user?.status]);

  if (isPending) return <LoadingState title="ログイン状態を確認しています" />;
  if (!session || user?.status === 'withdrawn') {
    return <LoadingState title="画面を切り替えています" />;
  }
  return children;
}
