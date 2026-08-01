'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ErrorState, LoadingState } from '@/components/mypage/AsyncState';
import { fetchMyProfile, fetchPublicUserProfile } from '@/lib/api/mypage-profile';
import type { PublicProfile, PublicUserProfile } from '@/types/mypage';
import { ProfileAvatar } from './ProfileAvatar';

type ProfileViewProps =
  { isOwnProfile: true; userId?: never } | { isOwnProfile: false; userId: string };

function formatRegisteredAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '確認できません';
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

export function ProfileView(props: ProfileViewProps) {
  const [profile, setProfile] = useState<PublicProfile | PublicUserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let ignore = false;
    const request = props.isOwnProfile ? fetchMyProfile() : fetchPublicUserProfile(props.userId);

    request
      .then((result) => {
        if (!ignore) setProfile(result);
      })
      .catch(() => {
        if (!ignore) {
          setErrorMessage('公開プロフィールを取得できませんでした。');
        }
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [props.isOwnProfile, props.userId, retryCount]);

  if (isLoading) {
    return <LoadingState title="公開プロフィールを読み込んでいます" />;
  }

  if (errorMessage || !profile) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-8">
        <ErrorState
          title="公開プロフィールを表示できません"
          description={errorMessage}
          onRetry={() => {
            setIsLoading(true);
            setErrorMessage('');
            setRetryCount((count) => count + 1);
          }}
        />
      </div>
    );
  }

  const nickname = profile.nickname || 'ユーザー';
  const isDetailedProfile = 'registeredAt' in profile;

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <section className="border-gray-scale bg-gray-light rounded-3xl border p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
          <ProfileAvatar avatarUrl={profile.avatarUrl} nickname={nickname} />
          <div className="min-w-0 flex-1">
            <p className="text-secondary text-sm font-semibold">公開プロフィール</p>
            <h1 className="text-txt-main mt-1 text-2xl font-bold break-words">{nickname}</h1>
            {isDetailedProfile && (
              <dl className="text-txt-main/70 mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm sm:justify-start">
                <div>
                  <dt className="sr-only">登録日</dt>
                  <dd>登録日：{formatRegisteredAt(profile.registeredAt)}</dd>
                </div>
                <div>
                  <dt className="sr-only">スレッド数</dt>
                  <dd>スレッド：{profile.threadCount}件</dd>
                </div>
              </dl>
            )}
          </div>
        </div>

        <div className="bg-bg border-gray-scale mt-7 rounded-2xl border p-5">
          <h2 className="text-txt-main font-bold">自己紹介</h2>
          <p className="text-txt-main/80 mt-3 leading-7 break-words whitespace-pre-wrap">
            {profile.bio || '自己紹介はまだ設定されていません。'}
          </p>
        </div>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          {props.isOwnProfile && (
            <Link
              href="/mypage/profile/edit"
              className="bg-accent text-txt-main hover:bg-accent-yellow flex-1 rounded-xl px-4 py-3 text-center font-semibold transition"
            >
              プロフィールを編集
            </Link>
          )}
          <Link
            href={props.isOwnProfile ? '/mypage' : '/community'}
            className="border-secondary text-secondary hover:bg-primary/20 flex-1 rounded-xl border px-4 py-3 text-center font-semibold transition"
          >
            {props.isOwnProfile ? 'マイページへ戻る' : 'コミュニティへ戻る'}
          </Link>
        </div>
      </section>
    </main>
  );
}
