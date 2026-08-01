'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { FeedbackMessage } from '@/components/FeedbackMessage';

type WithdrawalDialogProps = {
  isOpen: boolean;
  isSubmitting: boolean;
  hasBlockingSubscription: boolean;
  errorMessage: string;
  onCancel: () => void;
  onConfirm: (currentPassword: string) => Promise<void>;
};

export function WithdrawalDialog({
  isOpen,
  isSubmitting,
  hasBlockingSubscription,
  errorMessage,
  onCancel,
  onConfirm,
}: WithdrawalDialogProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    cancelButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isSubmitting) onCancel();
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isOpen, isSubmitting, onCancel]);

  if (!isOpen) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || hasBlockingSubscription) return;

    if (!currentPassword) {
      setPasswordError('現在のパスワードを入力してください。');
      return;
    }

    setPasswordError('');
    try {
      await onConfirm(currentPassword);
    } finally {
      setCurrentPassword('');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) onCancel();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="withdrawal-title"
        aria-describedby="withdrawal-description"
        className="border-gray-scale bg-bg max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border p-6 shadow-xl"
      >
        <h2 id="withdrawal-title" className="text-txt-main text-xl font-bold">
          退会手続きを行いますか？
        </h2>
        <div
          id="withdrawal-description"
          className="text-txt-main/80 mt-3 space-y-2 text-sm leading-6"
        >
          <p>退会すると、次の機能を利用できなくなります。</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>マイページと登録情報の確認</li>
            <li>スレッド履歴と契約情報の確認</li>
            <li>コミュニティへの投稿など会員向け機能</li>
          </ul>
          <p>投稿済みの内容は削除されず、投稿者名は「退会済みユーザー」と表示されます。</p>
        </div>

        {hasBlockingSubscription && (
          <div className="border-momiji/50 bg-momiji/10 text-txt-main mt-4 rounded-xl border px-4 py-3 text-sm">
            有効な契約があります。契約を解約してから退会してください。
          </div>
        )}

        <form className="mt-5" noValidate onSubmit={handleSubmit}>
          <label className="block">
            <span className="text-txt-main text-sm font-semibold">
              本人確認のため現在のパスワードを入力
            </span>
            <input
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              autoComplete="current-password"
              disabled={hasBlockingSubscription || isSubmitting}
              aria-invalid={Boolean(passwordError)}
              aria-describedby="withdrawal-password-error"
              className="border-gray-scale bg-gray-light text-txt-main focus:border-secondary focus:ring-primary/50 mt-2 w-full rounded-xl border px-3 py-2.5 outline-none focus:ring-2 disabled:opacity-60"
            />
            {passwordError && (
              <span
                id="withdrawal-password-error"
                role="alert"
                className="text-momiji mt-1 block text-sm"
              >
                {passwordError}
              </span>
            )}
          </label>

          {errorMessage && (
            <div className="mt-4">
              <FeedbackMessage tone="error">{errorMessage}</FeedbackMessage>
            </div>
          )}

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              ref={cancelButtonRef}
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="border-secondary text-secondary hover:bg-primary/20 rounded-xl border px-4 py-2.5 font-semibold disabled:opacity-50"
            >
              キャンセル
            </button>
            <button
              type="submit"
              disabled={isSubmitting || hasBlockingSubscription}
              className="bg-momiji text-txt-main hover:bg-momiji/80 rounded-xl px-4 py-2.5 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? '退会処理中…' : '退会を確定する'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
