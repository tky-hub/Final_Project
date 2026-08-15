'use client';

import { useEffect, useRef } from 'react';
import { FeedbackMessage } from '@/components/FeedbackMessage';

type LogoutConfirmDialogProps = {
  isOpen: boolean;
  isSubmitting: boolean;
  errorMessage: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export function LogoutConfirmDialog({
  isOpen,
  isSubmitting,
  errorMessage,
  onCancel,
  onConfirm,
}: LogoutConfirmDialogProps) {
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
        aria-labelledby="logout-dialog-title"
        aria-describedby="logout-dialog-description"
        className="border-gray-scale bg-bg max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto rounded-2xl border p-4 shadow-xl sm:p-6"
      >
        <h2 id="logout-dialog-title" className="text-txt-main text-xl font-bold">
          ログアウトしますか？
        </h2>
        <p id="logout-dialog-description" className="text-txt-main/70 mt-3 text-sm leading-6">
          ログアウトすると、マイページを利用するには再度ログインが必要です。
        </p>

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
            className="border-gray-scale text-txt-main hover:bg-gray-light rounded-xl border px-4 py-2 font-semibold disabled:opacity-50"
          >
            キャンセル
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="bg-momiji text-txt-main hover:bg-momiji/80 rounded-xl px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? 'ログアウト中…' : 'ログアウト'}
          </button>
        </div>
      </section>
    </div>
  );
}
