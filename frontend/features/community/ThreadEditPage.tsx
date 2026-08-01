'use client';

import { ErrorState, LoadingState } from '@/components/community/CommunityAsyncState';
import { communityApi, communityErrorMessage } from '@/lib/api/community';
import { authClient } from '@/lib/auth-client';
import type { ThreadDetail } from '@/types/community';
import type { MypageSessionUser } from '@/types/mypage';
import { useEffect, useState } from 'react';
import { ThreadForm } from './ThreadForm';

export function ThreadEditPage({ threadId }: { threadId: string }) {
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as MypageSessionUser | undefined;
  const [thread, setThread] = useState<ThreadDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    communityApi
      .findThread(threadId)
      .then((response) => {
        if (active) setThread(response);
      })
      .catch((reason: unknown) => {
        if (active) setError(communityErrorMessage(reason));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [threadId]);

  if (loading || isPending) return <LoadingState title="編集内容を読み込んでいます" />;
  if (error || !thread) {
    return <ErrorState title="スレッドを取得できませんでした" description={error ?? undefined} />;
  }
  if (user?.id !== thread.author.userId) {
    return (
      <ErrorState
        title="このスレッドを編集する権限がありません"
        description="投稿者本人だけが編集できます。"
      />
    );
  }
  return <ThreadForm mode="edit" thread={thread} />;
}
