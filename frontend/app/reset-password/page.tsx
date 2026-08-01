'use client';

import { authClient } from '@/lib/auth-client';
import Link from 'next/link';
import { FormEvent, Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-md px-4 py-12">読み込み中…</main>}>
      <ResetPasswordForm />
    </Suspense>
  );
}

function ResetPasswordForm() {
  const token = useSearchParams().get('token');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    const form = new FormData(event.currentTarget);
    const { error } = await authClient.requestPasswordReset({
      email: String(form.get('email') ?? ''),
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setMessage(
      error
        ? '再設定メールを送信できませんでした。時間をおいて再度お試しください。'
        : '登録済みのメールアドレスの場合、再設定メールを送信しました。',
    );
    setIsSubmitting(false);
  }

  async function handleReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    const form = new FormData(event.currentTarget);
    const password = String(form.get('password') ?? '');
    const confirmation = String(form.get('confirmation') ?? '');

    if (password !== confirmation) {
      setMessage('確認用パスワードが一致しません。');
      setIsSubmitting(false);
      return;
    }

    const { error } = await authClient.resetPassword({
      newPassword: password,
      token: token ?? '',
    });

    setMessage(
      error
        ? '再設定リンクが無効または期限切れです。'
        : 'パスワードを再設定しました。ログイン画面からログインしてください。',
    );
    setIsSubmitting(false);
  }

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-6 text-2xl font-bold">パスワード再設定</h1>
      {token ? (
        <form className="space-y-4" onSubmit={handleReset}>
          <label className="block">
            <span className="mb-1 block">新しいパスワード</span>
            <input
              className="w-full rounded border px-3 py-2"
              name="password"
              type="password"
              minLength={8}
              autoComplete="new-password"
              required
            />
          </label>
          <label className="block">
            <span className="mb-1 block">確認用パスワード</span>
            <input
              className="w-full rounded border px-3 py-2"
              name="confirmation"
              type="password"
              minLength={8}
              autoComplete="new-password"
              required
            />
          </label>
          <button
            className="bg-accent w-full rounded px-4 py-2 disabled:opacity-50"
            type="submit"
            disabled={isSubmitting}
          >
            パスワードを再設定
          </button>
        </form>
      ) : (
        <form className="space-y-4" onSubmit={handleRequest}>
          <label className="block">
            <span className="mb-1 block">メールアドレス</span>
            <input
              className="w-full rounded border px-3 py-2"
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </label>
          <button
            className="bg-accent w-full rounded px-4 py-2 disabled:opacity-50"
            type="submit"
            disabled={isSubmitting}
          >
            再設定メールを送信
          </button>
        </form>
      )}
      {message && (
        <p className="mt-4" role="status">
          {message}
        </p>
      )}
      <Link className="mt-4 inline-block underline" href="/sign-in">
        ログイン画面へ戻る
      </Link>
    </main>
  );
}
