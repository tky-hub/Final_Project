'use client';

import { FormEvent, Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FeedbackMessage } from '@/components/FeedbackMessage';
import { authClient } from '@/lib/auth-client';
import type { MypageSessionUser, UserRole } from '@/types/mypage';

type FieldErrors = {
  email?: string;
  password?: string;
};

function getSafeRedirect(next: string | null, role?: UserRole) {
  if (next?.startsWith('/') && !next.startsWith('//')) return next;
  return role === 'admin' ? '/admin/places' : '/mypage';
}

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const errors: FieldErrors = {};

    if (!email) {
      errors.email = 'メールアドレスを入力してください。';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'メールアドレスの形式を確認してください。';
    }

    if (!password) {
      errors.password = 'パスワードを入力してください。';
    } else if (password.length < 8) {
      errors.password = 'パスワードは8文字以上で入力してください。';
    }

    setFieldErrors(errors);
    setMessage('');
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);

    try {
      const { data, error } = await authClient.signIn.email({ email, password });

      if (error) {
        if (error.status === 403) {
          router.replace('/account-unavailable');
          return;
        }

        setMessage('メールアドレスまたはパスワードを確認してください。');
        return;
      }

      const signedInUser = data?.user as MypageSessionUser | undefined;
      router.replace(getSafeRedirect(searchParams.get('next'), signedInUser?.role));
      router.refresh();
    } catch {
      setMessage('通信に失敗しました。時間をおいてもう一度お試しください。');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[calc(100vh-7rem)] max-w-md items-center px-4 py-12">
      <section className="border-gray-scale bg-gray-light w-full rounded-3xl border p-6 shadow-sm sm:p-8">
        <div className="mb-7 text-center">
          <p className="text-secondary text-sm font-semibold">めぐり結び</p>
          <h1 className="text-txt-main mt-2 text-2xl font-bold">ログイン</h1>
          <p className="text-txt-main/70 mt-2 text-sm">
            登録したメールアドレスでログインしてください。
          </p>
        </div>

        <form className="space-y-5" noValidate onSubmit={handleSubmit}>
          <label className="block">
            <span className="text-txt-main mb-1.5 block text-sm font-medium">メールアドレス</span>
            <input
              className="border-gray-scale bg-bg text-txt-main focus:border-secondary focus:ring-primary/50 w-full rounded-xl border px-3 py-2.5 transition outline-none focus:ring-2"
              name="email"
              type="email"
              autoComplete="email"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'email-error' : undefined}
            />
            {fieldErrors.email && (
              <span id="email-error" className="text-momiji mt-1.5 block text-sm">
                {fieldErrors.email}
              </span>
            )}
          </label>

          <label className="block">
            <span className="text-txt-main mb-1.5 block text-sm font-medium">パスワード</span>
            <input
              className="border-gray-scale bg-bg text-txt-main focus:border-secondary focus:ring-primary/50 w-full rounded-xl border px-3 py-2.5 transition outline-none focus:ring-2"
              name="password"
              type="password"
              autoComplete="current-password"
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? 'password-error' : undefined}
            />
            {fieldErrors.password && (
              <span id="password-error" className="text-momiji mt-1.5 block text-sm">
                {fieldErrors.password}
              </span>
            )}
          </label>

          {message && <FeedbackMessage tone="error">{message}</FeedbackMessage>}

          <button
            className="bg-accent text-txt-main hover:bg-accent-yellow w-full rounded-xl px-4 py-3 font-semibold transition disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'ログインしています…' : 'ログイン'}
          </button>
        </form>

        <div className="mt-6 flex flex-col items-center gap-3 text-sm">
          <Link
            className="text-secondary font-medium underline-offset-4 hover:underline"
            href="/reset-password"
          >
            パスワードを忘れた方
          </Link>
          <p className="text-txt-main/70">
            アカウントをお持ちでない方は{' '}
            <Link
              className="text-secondary font-semibold underline-offset-4 hover:underline"
              href="/sign-up"
            >
              新規登録
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<main className="min-h-[calc(100vh-7rem)]" />}>
      <SignInForm />
    </Suspense>
  );
}
