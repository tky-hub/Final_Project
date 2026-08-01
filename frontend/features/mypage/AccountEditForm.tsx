'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FeedbackMessage } from '@/components/FeedbackMessage';
import { ErrorState, LoadingState } from '@/components/mypage/AsyncState';
import { fetchAccount, updateAccount } from '@/lib/api/mypage-account';
import { ApiError } from '@/lib/api/mypage-client';
import type { AccountInformation } from '@/types/mypage';

type FieldErrors = {
  name?: string;
  email?: string;
};

export function AccountEditForm() {
  const router = useRouter();
  const [account, setAccount] = useState<AccountInformation | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let ignore = false;

    fetchAccount()
      .then((result) => {
        if (ignore) return;
        setAccount(result);
        setName(result.name);
        setEmail(result.email);
      })
      .catch(() => {
        if (!ignore) setLoadError('登録情報を取得できませんでした。');
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [retryCount]);

  const hasChanges = useMemo(() => {
    if (!account) return false;
    return name !== account.name || email !== account.email;
  }, [account, email, name]);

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
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      errors.name = '名前を入力してください。';
    } else if (trimmedName.length > 50) {
      errors.name = '名前は50文字以内で入力してください。';
    }

    if (!trimmedEmail) {
      errors.email = 'メールアドレスを入力してください。';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'メールアドレスの形式を確認してください。';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleCancel() {
    if (hasChanges && !window.confirm('変更内容を破棄しますか？')) return;
    router.push('/mypage/account');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || !validate()) return;

    setIsSubmitting(true);
    setSubmitError('');

    try {
      await updateAccount({
        name: name.trim(),
        email: email.trim().toLowerCase(),
      });
      router.replace('/mypage/account?updated=account');
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setFieldErrors((current) => ({
          ...current,
          email: 'このメールアドレスは既に登録されています。',
        }));
      } else if (error instanceof ApiError && error.status === 401) {
        setSubmitError('認証状態を確認できませんでした。再度ログインしてください。');
      } else {
        setSubmitError('登録情報を更新できませんでした。もう一度お試しください。');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return <LoadingState title="登録情報を読み込んでいます" />;
  }

  if (loadError || !account) {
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
        <p className="text-secondary text-sm font-semibold">非公開情報</p>
        <h1 className="text-txt-main mt-1 text-2xl font-bold">登録情報を編集</h1>

        <form className="mt-7 space-y-6" noValidate onSubmit={handleSubmit}>
          <label className="block">
            <span className="text-txt-main text-sm font-semibold">名前</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={50}
              autoComplete="name"
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby="name-count name-error"
              className="border-gray-scale bg-bg text-txt-main focus:border-secondary focus:ring-primary/50 mt-2 w-full rounded-xl border px-3 py-2.5 outline-none focus:ring-2"
            />
            <span id="name-count" className="text-txt-main/60 mt-1 block text-right text-xs">
              {name.length}/50
            </span>
            {fieldErrors.name && (
              <span id="name-error" role="alert" className="text-momiji mt-1 block text-sm">
                {fieldErrors.name}
              </span>
            )}
          </label>

          <label className="block">
            <span className="text-txt-main text-sm font-semibold">メールアドレス</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby="email-error email-help"
              className="border-gray-scale bg-bg text-txt-main focus:border-secondary focus:ring-primary/50 mt-2 w-full rounded-xl border px-3 py-2.5 outline-none focus:ring-2"
            />
            <span id="email-help" className="text-txt-main/60 mt-1 block text-xs">
              変更時は新しいメールアドレスの確認が必要になる場合があります。
            </span>
            {fieldErrors.email && (
              <span id="email-error" role="alert" className="text-momiji mt-1 block text-sm">
                {fieldErrors.email}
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
              className="bg-accent text-txt-main hover:bg-accent-yellow rounded-xl px-5 py-3 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? '更新しています…' : '変更を保存'}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
