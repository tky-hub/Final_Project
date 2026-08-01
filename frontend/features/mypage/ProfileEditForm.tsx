'use client';

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FeedbackMessage } from '@/components/FeedbackMessage';
import { ErrorState, LoadingState } from '@/components/mypage/AsyncState';
import { fetchMyProfile, updateMyProfile, uploadMyAvatar } from '@/lib/api/mypage-profile';
import type { PublicProfile } from '@/types/mypage';
import { ProfileAvatar } from './ProfileAvatar';

const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

type FieldErrors = {
  nickname?: string;
  bio?: string;
  avatar?: string;
};

export function ProfileEditForm() {
  const router = useRouter();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [nickname, setNickname] = useState('');
  const [bio, setBio] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let ignore = false;
    fetchMyProfile()
      .then((result) => {
        if (ignore) return;
        setProfile(result);
        setNickname(result.nickname);
        setBio(result.bio ?? '');
      })
      .catch(() => {
        if (!ignore) setLoadError('公開プロフィールを取得できませんでした。');
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [retryCount]);

  const avatarPreview = useMemo(
    () => (avatarFile ? URL.createObjectURL(avatarFile) : null),
    [avatarFile],
  );

  useEffect(
    () => () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    },
    [avatarPreview],
  );

  const hasChanges = useMemo(() => {
    if (!profile) return false;
    return nickname !== profile.nickname || bio !== (profile.bio ?? '') || avatarFile !== null;
  }, [avatarFile, bio, nickname, profile]);

  useEffect(() => {
    function warnBeforeUnload(event: BeforeUnloadEvent) {
      if (!hasChanges || isSubmitting) return;
      event.preventDefault();
    }

    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, [hasChanges, isSubmitting]);

  function validate() {
    const errors: FieldErrors = {};
    const trimmedNickname = nickname.trim();

    if (!trimmedNickname) {
      errors.nickname = 'ニックネームを入力してください。';
    } else if (trimmedNickname.length > 30) {
      errors.nickname = 'ニックネームは30文字以内で入力してください。';
    }

    if (bio.trim().length > 300) {
      errors.bio = '自己紹介は300文字以内で入力してください。';
    }

    if (avatarFile) {
      if (!ALLOWED_AVATAR_TYPES.includes(avatarFile.type)) {
        errors.avatar = 'JPEG、PNG、WebP形式の画像を選択してください。';
      } else if (avatarFile.size > AVATAR_MAX_BYTES) {
        errors.avatar = '画像は5MB以下にしてください。';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setAvatarFile(file);
    setFieldErrors((current) => ({ ...current, avatar: undefined }));
  }

  function handleCancel() {
    if (hasChanges && !window.confirm('変更内容を破棄しますか？')) return;
    router.push('/mypage/profile');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || !validate()) return;

    setIsSubmitting(true);
    setSubmitError('');

    try {
      let nextAvatarUrl = profile?.avatarUrl ?? null;
      if (avatarFile) {
        const avatar = await uploadMyAvatar(avatarFile);
        nextAvatarUrl = avatar.avatarUrl;
      }

      const updated = await updateMyProfile({
        nickname: nickname.trim(),
        bio: bio.trim() || null,
      });

      setProfile({ ...updated, avatarUrl: nextAvatarUrl });
      setAvatarFile(null);
      router.replace('/mypage/profile?updated=1');
      router.refresh();
    } catch {
      setSubmitError(
        'プロフィールを保存できませんでした。入力内容を確認して、もう一度お試しください。',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return <LoadingState title="プロフィールを読み込んでいます" />;
  }

  if (loadError || !profile) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-8">
        <ErrorState
          title="編集画面を表示できません"
          description={loadError}
          onRetry={() => {
            setIsLoading(true);
            setLoadError('');
            setRetryCount((count) => count + 1);
          }}
        />
      </div>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <section className="border-gray-scale bg-gray-light rounded-3xl border p-6 shadow-sm sm:p-8">
        <p className="text-secondary text-sm font-semibold">公開プロフィール</p>
        <h1 className="text-txt-main mt-2 text-2xl font-bold">プロフィール編集</h1>

        <form className="mt-7 space-y-6" noValidate onSubmit={handleSubmit}>
          <div>
            <span className="text-txt-main block text-sm font-semibold">アバター画像</span>
            <div className="mt-3 flex flex-col items-center gap-4 sm:flex-row">
              <ProfileAvatar
                avatarUrl={avatarPreview ?? profile.avatarUrl}
                nickname={nickname || 'ユーザー'}
              />
              <div className="flex-1">
                <label className="bg-accent text-txt-main hover:bg-accent-yellow inline-flex cursor-pointer rounded-xl px-4 py-2.5 text-sm font-semibold transition">
                  画像を選択
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    className="sr-only"
                    aria-describedby="avatar-help avatar-error"
                  />
                </label>
                <p id="avatar-help" className="text-txt-main/70 mt-2 text-xs">
                  JPEG・PNG・WebP、5MB以下
                </p>
                {fieldErrors.avatar && (
                  <p id="avatar-error" role="alert" className="text-momiji mt-1 text-sm">
                    {fieldErrors.avatar}
                  </p>
                )}
              </div>
            </div>
          </div>

          <label className="block">
            <span className="text-txt-main block text-sm font-semibold">ニックネーム</span>
            <input
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              maxLength={30}
              aria-invalid={Boolean(fieldErrors.nickname)}
              aria-describedby="nickname-count nickname-error"
              className="border-gray-scale bg-bg text-txt-main focus:border-secondary focus:ring-primary/50 mt-2 w-full rounded-xl border px-3 py-2.5 outline-none focus:ring-2"
            />
            <span id="nickname-count" className="text-txt-main/60 mt-1 block text-right text-xs">
              {nickname.length}/30
            </span>
            {fieldErrors.nickname && (
              <span id="nickname-error" role="alert" className="text-momiji mt-1 block text-sm">
                {fieldErrors.nickname}
              </span>
            )}
          </label>

          <label className="block">
            <span className="text-txt-main block text-sm font-semibold">自己紹介</span>
            <textarea
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              rows={6}
              maxLength={300}
              aria-invalid={Boolean(fieldErrors.bio)}
              aria-describedby="bio-count bio-error"
              className="border-gray-scale bg-bg text-txt-main focus:border-secondary focus:ring-primary/50 mt-2 w-full resize-y rounded-xl border px-3 py-2.5 outline-none focus:ring-2"
            />
            <span id="bio-count" className="text-txt-main/60 mt-1 block text-right text-xs">
              {bio.length}/300
            </span>
            {fieldErrors.bio && (
              <span id="bio-error" role="alert" className="text-momiji mt-1 block text-sm">
                {fieldErrors.bio}
              </span>
            )}
          </label>

          {submitError && <FeedbackMessage tone="error">{submitError}</FeedbackMessage>}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleCancel}
              disabled={isSubmitting}
              className="border-secondary text-secondary hover:bg-primary/20 rounded-xl border px-5 py-3 font-semibold disabled:opacity-50"
            >
              キャンセル
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !hasChanges}
              className="bg-accent text-txt-main hover:bg-accent-yellow rounded-xl px-5 py-3 font-semibold transition disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? '保存しています…' : '変更を保存'}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
