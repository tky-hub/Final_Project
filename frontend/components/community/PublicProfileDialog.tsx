'use client';

import { ErrorState, LoadingState } from '@/components/community/CommunityAsyncState';
import { communityApi, communityErrorMessage } from '@/lib/api/community';
import type { CommunityAuthor, PublicProfile } from '@/types/community';
import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export function PublicProfileDialog({
  author,
  onClose,
}: {
  author: CommunityAuthor | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(author));

  useEffect(() => {
    if (!author) return;
    dialogRef.current?.showModal();
    communityApi
      .findPublicProfile(author.userId)
      .then(setProfile)
      .catch((reason: unknown) => setError(communityErrorMessage(reason)))
      .finally(() => setLoading(false));
  }, [author]);

  if (!author) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="public-profile-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={onClose}
      className="backdrop:bg-txt-main/50 m-auto w-[min(90vw,28rem)] rounded-3xl bg-white p-0 shadow-2xl"
    >
      <div className="relative p-6">
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="公開プロフィールを閉じる"
          className="hover:bg-gray-light absolute top-4 right-4 rounded-full p-2"
        >
          <X className="size-5" />
        </button>
        <h2 id="public-profile-title" className="text-xl font-bold">
          公開プロフィール
        </h2>
        {loading && <LoadingState title="プロフィールを読み込んでいます" />}
        {error && <ErrorState title="プロフィールを取得できませんでした" description={error} />}
        {profile && (
          <div className="mt-6 text-center">
            <div className="bg-primary/30 mx-auto flex size-20 items-center justify-center overflow-hidden rounded-full">
              {profile.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatarUrl}
                  alt={`${profile.nickname}さんのアバター`}
                  className="size-full object-cover"
                />
              ) : (
                <span className="text-secondary text-2xl" aria-hidden="true">
                  ♙
                </span>
              )}
            </div>
            <p className="mt-3 text-lg font-bold">{profile.nickname}</p>
            {!profile.profileRegistered ? (
              <p className="text-iwa mt-3 text-sm">公開プロフィールはまだ登録されていません。</p>
            ) : (
              <p className="mt-4 text-left text-sm leading-7 whitespace-pre-wrap">
                {profile.bio || '自己紹介は未登録です。'}
              </p>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
