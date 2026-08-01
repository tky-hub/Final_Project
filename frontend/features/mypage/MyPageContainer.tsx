'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ErrorState, LoadingState } from '@/components/mypage/AsyncState';
import { fetchUserSummary } from '@/lib/api/user-summary';
import type { UserSummary } from '@/types/user-summary';
import { MyPageTabs } from './MyPageTabs';

type MyPageContainerProps = {
  userId?: string;
  isOwnPage: boolean;
};

export function MyPageContainer({ userId, isOwnPage }: MyPageContainerProps) {
  const [summary, setSummary] = useState<UserSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    fetchUserSummary(userId)
      .then((result) => {
        if (ignore) return;
        setSummary(result);
      })
      .catch(() => {
        if (ignore) return;
        setErrorMessage('ユーザー情報を取得できませんでした。');
      })
      .finally(() => {
        if (ignore) return;
        setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [userId]);

  if (isLoading) {
    return <LoadingState title="プロフィールを読み込んでいます" />;
  }

  if (errorMessage || !summary) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-8">
        <ErrorState
          title="プロフィールを表示できません"
          description={errorMessage ?? 'ユーザー情報を取得できませんでした。'}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6">
      <div className="flex items-center gap-4">
        <Image
          src={summary.avatarUrl ?? '/default-avatar.png'}
          alt={`${summary.displayName}のアバター`}
          width={64}
          height={64}
          className="h-16 w-16 rounded-full object-cover"
        />
        <div className="flex-1">
          <p className="text-txt-main text-lg font-bold">{summary.displayName}</p>
          <div className="text-txt-main/70 flex gap-4 text-sm">
            <span>バッジ {summary.badgeCount}</span>
            <span>お気に入り {summary.favoriteCount}</span>
          </div>
        </div>
        {isOwnPage && (
          <Link
            href="/mypage/edit"
            className="border-txt-main/30 text-txt-main rounded-full border px-4 py-1.5 text-sm"
          >
            プロフィール編集
          </Link>
        )}
      </div>

      <MyPageTabs />
    </div>
  );
}
