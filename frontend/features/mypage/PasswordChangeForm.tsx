'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FeedbackMessage } from '@/components/FeedbackMessage';
import { updatePassword } from '@/lib/api/mypage-account';
import { ApiError } from '@/lib/api/mypage-client';

type FieldErrors = {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
};

export function PasswordChangeForm() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function clearPasswords() {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  }

  function validate() {
    const errors: FieldErrors = {};
    if (!currentPassword) {
      errors.currentPassword = '現在のパスワードを入力してください。';
    }
    if (!newPassword) {
      errors.newPassword = '新しいパスワードを入力してください。';
    } else if (newPassword.length < 8) {
      errors.newPassword = '新しいパスワードは8文字以上で入力してください。';
    }
    if (!confirmPassword) {
      errors.confirmPassword = '確認用パスワードを入力してください。';
    } else if (newPassword !== confirmPassword) {
      errors.confirmPassword = '新しいパスワードと確認用パスワードが一致しません。';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || !validate()) return;

    setIsSubmitting(true);
    setSubmitError('');

    try {
      await updatePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      clearPasswords();
      router.replace('/mypage/account?updated=password');
      router.refresh();
    } catch (error) {
      clearPasswords();
      if (error instanceof ApiError && [400, 401].includes(error.status)) {
        setSubmitError('現在のパスワードを確認してください。');
      } else {
        setSubmitError('パスワードを変更できませんでした。もう一度お試しください。');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <section className="border-gray-scale bg-gray-light rounded-3xl border p-6 shadow-sm sm:p-8">
        <p className="text-secondary text-sm font-semibold">セキュリティ</p>
        <h1 className="text-txt-main mt-1 text-2xl font-bold">パスワードを変更</h1>
        <p className="text-txt-main/70 mt-2 text-sm">パスワードは8文字以上で設定してください。</p>

        <form className="mt-7 space-y-5" noValidate onSubmit={handleSubmit}>
          <PasswordField
            id="current-password"
            label="現在のパスワード"
            value={currentPassword}
            autoComplete="current-password"
            error={fieldErrors.currentPassword}
            onChange={setCurrentPassword}
          />
          <PasswordField
            id="new-password"
            label="新しいパスワード"
            value={newPassword}
            autoComplete="new-password"
            error={fieldErrors.newPassword}
            onChange={setNewPassword}
          />
          <PasswordField
            id="confirm-password"
            label="新しいパスワード（確認）"
            value={confirmPassword}
            autoComplete="new-password"
            error={fieldErrors.confirmPassword}
            onChange={setConfirmPassword}
          />

          {submitError && <FeedbackMessage tone="error">{submitError}</FeedbackMessage>}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => {
                clearPasswords();
                router.push('/mypage/account');
              }}
              disabled={isSubmitting}
              className="border-secondary text-secondary hover:bg-primary/20 rounded-xl border px-5 py-3 font-semibold disabled:opacity-50"
            >
              キャンセル
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-accent text-txt-main hover:bg-accent-yellow rounded-xl px-5 py-3 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? '変更しています…' : 'パスワードを変更'}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}

type PasswordFieldProps = {
  id: string;
  label: string;
  value: string;
  autoComplete: string;
  error?: string;
  onChange: (value: string) => void;
};

function PasswordField({ id, label, value, autoComplete, error, onChange }: PasswordFieldProps) {
  return (
    <label className="block">
      <span className="text-txt-main text-sm font-semibold">{label}</span>
      <input
        id={id}
        type="password"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-error`}
        className="border-gray-scale bg-bg text-txt-main focus:border-secondary focus:ring-primary/50 mt-2 w-full rounded-xl border px-3 py-2.5 outline-none focus:ring-2"
      />
      {error && (
        <span id={`${id}-error`} role="alert" className="text-momiji mt-1 block text-sm">
          {error}
        </span>
      )}
    </label>
  );
}
