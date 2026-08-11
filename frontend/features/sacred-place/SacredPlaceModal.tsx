// frontend/features/sacred-place/SacredPlaceModal.tsx
'use client';

import { AuthPromptModal } from '@/components/auth/AuthPromptModal';
import { FavoriteButton } from '@/components/favorites/FavoriteButton';
import { useIsMember } from '@/hooks/useIsMember';
import { useSacredPlaceSummary } from '@/hooks/useSacredPlaceSummary';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

function formatPublishedAt(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

interface SacredPlaceModalProps {
  siteId: string | null;
  onClose: () => void;
}

/**
 * 聖地情報プレビューモーダル。
 * Home画面のピンクリック時（#31）に開き、聖地名・写真・紹介文・最新投稿を表示する。
 * 「詳しくは→」で聖地情報詳細ページ（#39）へ遷移する。
 */
export function SacredPlaceModal({ siteId, onClose }: SacredPlaceModalProps) {
  const { place, isLoading, errorMessage } = useSacredPlaceSummary(siteId);
  const isMember = useIsMember();
  const router = useRouter();
  const [isAuthPromptOpen, setIsAuthPromptOpen] = useState(false);

  if (!siteId) {
    return null;
  }

  const handlePostClick = () => {
    if (!isMember) {
      setIsAuthPromptOpen(true);
      return;
    }
    router.push(`/posts/new?siteId=${siteId}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="聖地情報プレビュー"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      data-testid="sacred-place-modal-overlay"
      onClick={onClose}
    >
      <div
        className="bg-gray-light relative flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl"
        onClick={(e) => e.stopPropagation()}
        data-testid="sacred-place-modal"
      >
        {/* 閉じるボタン（Homeへ戻る） */}
        <button
          type="button"
          aria-label="閉じる"
          onClick={onClose}
          className="text-txt-main/70 hover:text-txt-main absolute top-4 right-4 z-10 text-2xl leading-none"
          data-testid="sacred-place-modal-close"
        >
          ×
        </button>

        {/* 本文 */}
        <div className="overflow-y-auto p-6">
          {isLoading && (
            <p
              className="text-txt-main/70 py-8 text-center text-sm"
              data-testid="sacred-place-modal-loading"
            >
              読み込み中...
            </p>
          )}

          {!isLoading && !place && errorMessage && (
            <p
              className="py-8 text-center text-sm text-red-600"
              data-testid="sacred-place-modal-error"
            >
              {errorMessage}
            </p>
          )}

          {!isLoading && place && (
            <>
              {/* 聖地名 */}
              <div
                className="flex items-start justify-between gap-2 pr-10"
                data-testid="sacred-place-name"
              >
                <div>
                  <p className="text-txt-main/60 text-xs">{place.prefecture}</p>
                  <h2 className="text-txt-main font-zen-antique-soft text-lg font-bold">
                    {place.name}
                  </h2>
                </div>
                <FavoriteButton />
              </div>

              {/* 写真（この聖地に紐づく最新投稿の写真。シード優先の場合はシードの写真）
                  unoptimized: モックデータがdata URIのため。実写真（S3等）に差し替わり次第外す */}
              <div
                className="relative mt-3 aspect-video w-full overflow-hidden rounded-lg"
                data-testid="sacred-place-photo"
              >
                {place.photoUrl ? (
                  <Image
                    src={place.photoUrl}
                    alt={place.name}
                    fill
                    unoptimized
                    sizes="(min-width: 640px) 512px, 100vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="bg-gray-scale/20 text-txt-main/60 flex h-full items-center justify-center text-sm">
                    写真はありません
                  </div>
                )}
              </div>

              {/* 紹介文（sacred_sites.description） */}
              <p
                className="text-txt-main/90 mt-3 text-sm leading-relaxed"
                data-testid="sacred-place-description"
              >
                {place.description}
              </p>

              {/* 最新投稿。シードデータがある場合はシードを優先表示 */}
              <div
                className="border-gray-scale mt-4 border-t pt-3"
                data-testid="sacred-place-latest-post"
              >
                {place.isSeed ? (
                  <p className="text-txt-main/70 text-xs">運営が選定した聖地情報です</p>
                ) : place.latestPost ? (
                  <p className="text-txt-main/70 text-xs">
                    最新の投稿：{formatPublishedAt(place.latestPost.publishedAt)}
                  </p>
                ) : (
                  <p className="text-txt-main/70 text-xs">まだ投稿がありません</p>
                )}
              </div>

              {/* 投稿するボタン：会員は投稿画面（#40）へ、ゲストはAuthPromptModal */}
              <button
                type="button"
                onClick={handlePostClick}
                className="bg-accent text-txt-main mt-4 block w-full rounded-full py-2.5 text-center text-sm font-bold"
                data-testid="sacred-place-post-button"
              >
                投稿する
              </button>

              {/* 詳しくは→ボタン：聖地情報詳細ページ（#39）へ */}
              <Link
                href={`/sacred-places/${place.id}`}
                className="bg-secondary text-txt-sub mt-3 block w-full rounded-full py-2.5 text-center text-sm font-bold"
                data-testid="sacred-place-detail-link"
              >
                詳しくは →
              </Link>

              <AuthPromptModal
                isOpen={isAuthPromptOpen}
                onClose={() => setIsAuthPromptOpen(false)}
                message="写真を投稿するには、ログインまたは新規登録が必要です。"
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
