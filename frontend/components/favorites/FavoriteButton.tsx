// frontend/components/favorites/FavoriteButton.tsx
'use client';

import { AuthPromptModal } from '@/components/auth/AuthPromptModal';
import { addFavorite, fetchFavorites, removeFavorite } from '@/lib/api/favorites';
import { authClient } from '@/lib/auth-client';
import { useEffect, useState } from 'react';

type FavoriteButtonProps = {
  mountainId: string;
  initialIsFavorite?: boolean;
  onChange?: (isFavorite: boolean) => void;
};

export function FavoriteButton({ mountainId, initialIsFavorite, onChange }: FavoriteButtonProps) {
  const { data: session, isPending: isSessionPending } = authClient.useSession();
  const [isFavorite, setIsFavorite] = useState(initialIsFavorite ?? false);
  const [isLoading, setIsLoading] = useState(initialIsFavorite === undefined);
  const [isUpdating, setIsUpdating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isAuthPromptOpen, setIsAuthPromptOpen] = useState(false);

  useEffect(() => {
    if (isSessionPending) return;
    if (!session || initialIsFavorite !== undefined) return;

    let ignore = false;
    fetchFavorites()
      .then(({ favorites }) => {
        if (!ignore) setIsFavorite(favorites.some((item) => item.mountainId === mountainId));
      })
      .catch(() => {
        if (!ignore) setErrorMessage('お気に入り状態を取得できませんでした。');
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [initialIsFavorite, isSessionPending, mountainId, session]);

  async function handleClick() {
    if (!session) {
      setIsAuthPromptOpen(true);
      return;
    }
    if (isLoading || isUpdating) return;

    const nextValue = !isFavorite;
    setIsUpdating(true);
    setErrorMessage('');
    try {
      if (nextValue) await addFavorite(mountainId);
      else await removeFavorite(mountainId);
      setIsFavorite(nextValue);
      onChange?.(nextValue);
    } catch {
      setErrorMessage(
        nextValue
          ? 'お気に入りに登録できませんでした。もう一度お試しください。'
          : 'お気に入りを解除できませんでした。もう一度お試しください。',
      );
    } finally {
      setIsUpdating(false);
    }
  }

  const label = isFavorite ? 'お気に入りから解除' : 'お気に入りに登録';
  const isButtonLoading = isSessionPending || (Boolean(session) && isLoading);

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        aria-label={label}
        aria-pressed={isFavorite}
        disabled={isButtonLoading || isUpdating}
        onClick={handleClick}
        className={`border-gray-scale flex h-9 w-9 items-center justify-center rounded-full border bg-white text-lg transition disabled:cursor-wait disabled:opacity-60 ${
          isFavorite ? 'text-momiji' : 'text-txt-main/60'
        }`}
        data-testid="favorite-button"
      >
        {isFavorite ? '♥' : '♡'}
      </button>
      {errorMessage && (
        <p role="alert" className="max-w-56 text-right text-xs text-red-600">
          {errorMessage}
        </p>
      )}
      <AuthPromptModal
        isOpen={isAuthPromptOpen}
        onClose={() => setIsAuthPromptOpen(false)}
        message="お気に入りに登録するには、ログインまたは新規登録が必要です。"
      />
    </div>
  );
}
