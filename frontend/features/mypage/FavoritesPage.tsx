'use client';

import { EmptyState, ErrorState, LoadingState } from '@/components/mypage/AsyncState';
import { fetchFavorites, fetchMountainSacredPlaces, removeFavorite } from '@/lib/api/favorites';
import type { FavoriteMountain, RelatedSacredPlace } from '@/types/favorite';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export function FavoritesPage() {
  const router = useRouter();
  const [favorites, setFavorites] = useState<FavoriteMountain[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [updateError, setUpdateError] = useState('');
  const [busyMountainId, setBusyMountainId] = useState<string | null>(null);
  const [selectedMountain, setSelectedMountain] = useState<FavoriteMountain | null>(null);
  const [relatedSites, setRelatedSites] = useState<RelatedSacredPlace[]>([]);

  async function handleRetry() {
    setIsLoading(true);
    setLoadError('');
    try {
      const result = await fetchFavorites();
      setFavorites(result.favorites);
    } catch {
      setLoadError('お気に入り一覧を取得できませんでした。');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let ignore = false;

    fetchFavorites()
      .then((result) => {
        if (!ignore) setFavorites(result.favorites);
      })
      .catch(() => {
        if (!ignore) setLoadError('お気に入り一覧を取得できませんでした。');
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  async function handleOpen(favorite: FavoriteMountain) {
    if (busyMountainId) return;
    setBusyMountainId(favorite.mountainId);
    setUpdateError('');
    try {
      const result = await fetchMountainSacredPlaces(favorite.mountainId);
      if (result.count === 1) {
        router.push(`/sacred-places/${result.sites[0].id}`);
      } else if (result.count > 1) {
        setSelectedMountain(favorite);
        setRelatedSites(result.sites);
      } else {
        setUpdateError(`${favorite.mountainName}に関連する聖地はありません。`);
      }
    } catch {
      setUpdateError('関連する聖地を取得できませんでした。もう一度お試しください。');
    } finally {
      setBusyMountainId(null);
    }
  }

  async function handleRemove(favorite: FavoriteMountain) {
    if (busyMountainId) return;
    setBusyMountainId(favorite.mountainId);
    setUpdateError('');
    try {
      await removeFavorite(favorite.mountainId);
      setFavorites((current) => current.filter((item) => item.mountainId !== favorite.mountainId));
      if (selectedMountain?.mountainId === favorite.mountainId) setSelectedMountain(null);
    } catch {
      setUpdateError('お気に入りを解除できませんでした。もう一度お試しください。');
    } finally {
      setBusyMountainId(null);
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-secondary text-sm font-semibold">マイページ</p>
          <h1 className="text-txt-main mt-1 text-2xl font-bold">お気に入り</h1>
        </div>
        <Link href="/mypage" className="text-secondary text-sm font-semibold">
          ← マイページへ
        </Link>
      </div>

      <section className="mt-6" aria-label="お気に入りの山一覧">
        {isLoading ? (
          <LoadingState title="お気に入りを読み込んでいます" />
        ) : loadError ? (
          <ErrorState
            title="お気に入りを表示できません"
            description={loadError}
            onRetry={() => void handleRetry()}
          />
        ) : favorites.length === 0 ? (
          <EmptyState
            title="まだお気に入りに登録した山はありません"
            description="聖地の詳細から、気になる山を登録できます。"
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {favorites.map((favorite) => {
              const isBusy = busyMountainId === favorite.mountainId;
              return (
                <li
                  key={favorite.mountainId}
                  className="border-gray-scale rounded-2xl border bg-white p-4 shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => void handleOpen(favorite)}
                    disabled={Boolean(busyMountainId)}
                    className="text-txt-main focus-visible:ring-primary w-full text-left text-lg font-bold focus-visible:ring-2 focus-visible:outline-none disabled:opacity-60"
                  >
                    {favorite.mountainName}
                    <span className="text-secondary mt-2 block text-sm font-semibold">
                      {isBusy ? '関連聖地を確認中...' : '関連聖地を見る →'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRemove(favorite)}
                    disabled={Boolean(busyMountainId)}
                    className="text-momiji mt-3 text-sm font-semibold disabled:opacity-60"
                  >
                    お気に入りを解除
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {updateError && (
          <p role="alert" className="bg-momiji/10 text-txt-main mt-4 rounded-xl p-3 text-sm">
            {updateError}
          </p>
        )}
      </section>

      {selectedMountain && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="related-sites-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setSelectedMountain(null)}
        >
          <section
            className="bg-gray-light w-full max-w-md rounded-2xl p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="related-sites-title" className="text-txt-main text-lg font-bold">
              {selectedMountain.mountainName}の聖地を選択
            </h2>
            <ul className="mt-4 grid gap-2">
              {relatedSites.map((site) => (
                <li key={site.id}>
                  <Link
                    href={`/sacred-places/${site.id}`}
                    className="border-gray-scale text-txt-main hover:border-secondary block rounded-xl border bg-white px-4 py-3 font-semibold"
                  >
                    {site.name} →
                  </Link>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setSelectedMountain(null)}
              className="text-txt-main/70 mt-5 w-full text-sm"
            >
              閉じる
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
