// frontend/components/auth/AuthPromptModal.tsx
'use client';

type AuthPromptModalProps = {
  isOpen: boolean;
  onClose: () => void;
  /** モーダル上部の案内文。省略時は投稿時の文言（元々の固定文言）を表示する */
  message?: string;
};

const DEFAULT_MESSAGE = '写真を投稿するには、ログインまたは新規登録が必要です。';

export function AuthPromptModal({
  isOpen,
  onClose,
  message = DEFAULT_MESSAGE,
}: AuthPromptModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onClose}
    >
      <div
        className="text-txt-main mx-4 w-full max-w-sm rounded-lg bg-white/98 p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="mb-4 text-sm">{message}</p>

        <div className="flex flex-col gap-2">
          <a
            href="/sign-up"
            className="bg-accent text-txt-main rounded-full px-4 py-2 text-center text-sm font-medium"
          >
            新規登録
          </a>

          <a
            href="/sign-in"
            className="bg-secondary text-txt-sub rounded-full px-4 py-2 text-center text-sm font-medium"
          >
            ログイン
          </a>

          <button
            type="button"
            onClick={onClose}
            className="text-txt-main/70 mt-1 text-xs underline"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
}
