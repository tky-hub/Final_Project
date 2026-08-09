'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FeedbackMessage } from '@/components/FeedbackMessage';
import { authClient } from '@/lib/auth-client';

type FieldErrors = { name?: string; email?: string; password?: string; confirmation?: string };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isDuplicateEmail(error: { code?: string; status?: number }) {
  return error.status === 422 || error.code?.startsWith('USER_ALREADY_EXISTS');
}

export default function SignUpPage() {
  const router = useRouter();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name') ?? '').trim();
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const confirmation = String(form.get('confirmation') ?? '');
    const errors: FieldErrors = {};

    if (!name) errors.name = '表示名を入力してください。';
    else if (name.length > 50) errors.name = '表示名は50文字以内で入力してください。';
    if (!email) errors.email = 'メールアドレスを入力してください。';
    else if (!EMAIL_PATTERN.test(email)) errors.email = 'メールアドレスの形式を確認してください。';
    if (!password) errors.password = 'パスワードを入力してください。';
    else if (password.length < 8) errors.password = 'パスワードは8文字以上で入力してください。';
    if (!confirmation) errors.confirmation = '確認用パスワードを入力してください。';
    else if (password !== confirmation) errors.confirmation = 'パスワードが一致しません。';

    setFieldErrors(errors);
    setMessage('');
    if (Object.keys(errors).length) return;
    setIsSubmitting(true);
    try {
      const { error } = await authClient.signUp.email({ name, email, password });
      if (error) {
        setMessage(
          isDuplicateEmail(error)
            ? 'このメールアドレスは既に登録されています。ログインをお試しください。'
            : '登録できませんでした。入力内容を確認してもう一度お試しください。',
        );
        return;
      }
      router.replace('/mypage');
      router.refresh();
    } catch {
      setMessage('通信に失敗しました。時間をおいてもう一度お試しください。');
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputClass =
    'border-gray-scale bg-bg text-txt-main focus:border-secondary focus:ring-primary/50 w-full rounded-xl border px-3 py-2.5 transition outline-none focus:ring-2';
  return (
    <main className="mx-auto flex min-h-[calc(100vh-7rem)] max-w-md items-center px-4 py-12">
      <section className="border-gray-scale bg-gray-light w-full rounded-3xl border p-6 shadow-sm sm:p-8">
        <div className="mb-7 text-center">
          <p className="text-secondary text-sm font-semibold">めぐり結び</p>
          <h1 className="text-txt-main mt-2 text-2xl font-bold">新規会員登録</h1>
          <p className="text-txt-main/70 mt-2 text-sm">
            登山と聖地巡礼の記録を、ここから始めましょう。
          </p>
        </div>
        <form className="space-y-5" noValidate onSubmit={handleSubmit}>
          <Field label="表示名" error={fieldErrors.name} errorId="name-error">
            <input
              className={inputClass}
              name="name"
              autoComplete="name"
              maxLength={50}
              aria-invalid={!!fieldErrors.name}
              aria-describedby={fieldErrors.name ? 'name-error' : undefined}
            />
          </Field>
          <Field label="メールアドレス" error={fieldErrors.email} errorId="email-error">
            <input
              className={inputClass}
              name="email"
              type="email"
              autoComplete="email"
              aria-invalid={!!fieldErrors.email}
              aria-describedby={fieldErrors.email ? 'email-error' : undefined}
            />
          </Field>
          <Field
            label="パスワード"
            error={fieldErrors.password}
            errorId="password-error"
            help="8文字以上で入力してください。"
          >
            <input
              className={inputClass}
              name="password"
              type="password"
              autoComplete="new-password"
              aria-invalid={!!fieldErrors.password}
              aria-describedby={fieldErrors.password ? 'password-error' : 'password-help'}
            />
          </Field>
          <Field
            label="パスワード（確認）"
            error={fieldErrors.confirmation}
            errorId="confirmation-error"
          >
            <input
              className={inputClass}
              name="confirmation"
              type="password"
              autoComplete="new-password"
              aria-invalid={!!fieldErrors.confirmation}
              aria-describedby={fieldErrors.confirmation ? 'confirmation-error' : undefined}
            />
          </Field>
          {message && <FeedbackMessage tone="error">{message}</FeedbackMessage>}
          <button
            className="bg-accent text-txt-main hover:bg-accent-yellow w-full rounded-xl px-4 py-3 font-semibold transition disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? '登録しています…' : '会員登録する'}
          </button>
        </form>
        <p className="text-txt-main/70 mt-6 text-center text-sm">
          既にアカウントをお持ちの方は{' '}
          <Link
            className="text-secondary font-semibold underline-offset-4 hover:underline"
            href="/sign-in"
          >
            ログイン
          </Link>
        </p>
      </section>
    </main>
  );
}

function Field({
  label,
  error,
  errorId,
  help,
  children,
}: {
  label: string;
  error?: string;
  errorId: string;
  help?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-txt-main mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {help && (
        <span id="password-help" className="text-txt-main/60 mt-1.5 block text-xs">
          {help}
        </span>
      )}
      {error && (
        <span id={errorId} className="text-momiji mt-1.5 block text-sm">
          {error}
        </span>
      )}
    </label>
  );
}
