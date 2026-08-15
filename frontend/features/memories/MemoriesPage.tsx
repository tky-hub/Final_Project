'use client';

import { ConfirmDialog } from '@/components/community/ConfirmDialog';
import { deleteMemory, fetchMemories, fetchMemoriesSummary } from '@/lib/api/memories';
import type { MemoriesResponse, MemoriesSummary, MemoryItem, MemorySort } from '@/types/memory';
import { CalendarDays, Camera, ImageIcon, MapPin, Mountain, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

const PAGE_SIZE = 20;

function formatDate(value: string | null): string {
  if (!value) return '記録なし';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '日付不明';
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

function SummaryCards({ summary }: { summary: MemoriesSummary }) {
  const cards = [
    { label: '投稿した記録', value: `${summary.recordCount}件`, icon: Camera },
    { label: '記録した山', value: `${summary.mountainCount}座`, icon: Mountain },
    { label: '訪れた聖地', value: `${summary.siteCount}か所`, icon: MapPin },
    { label: '訪れた都道府県', value: `${summary.prefectureCount}地域`, icon: MapPin },
  ];

  return (
    <section aria-label="記録サマリー" className="mt-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <article
            key={label}
            className="border-gray-scale rounded-2xl border bg-white p-4 shadow-sm"
          >
            <Icon aria-hidden="true" className="text-secondary size-5" />
            <p className="text-txt-main mt-3 text-xl font-bold">{value}</p>
            <p className="text-txt-main/70 mt-1 text-xs">{label}</p>
          </article>
        ))}
      </div>
      <p className="text-txt-main/70 mt-3 flex items-center gap-2 text-sm">
        <CalendarDays aria-hidden="true" className="text-secondary size-4" />
        最終記録日：{formatDate(summary.lastRecordedAt)}
      </p>
    </section>
  );
}

function MemoriesSkeleton() {
  return (
    <div role="status" aria-label="記録を読み込んでいます" className="mt-6 animate-pulse">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="bg-gray-light h-28 rounded-2xl" />
        ))}
      </div>
      <div className="bg-gray-light mt-8 h-80 rounded-3xl" />
    </div>
  );
}

function MemoryCard({
  memory,
  isDeleting,
  onDelete,
}: {
  memory: MemoryItem;
  isDeleting: boolean;
  onDelete: () => void;
}) {
  return (
    <article className="border-gray-scale overflow-hidden rounded-3xl border bg-white shadow-sm sm:grid sm:grid-cols-[14rem_1fr]">
      <div className="bg-gray-light relative flex min-h-52 items-center justify-center overflow-hidden sm:min-h-full">
        {memory.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={memory.photoUrl}
            alt={`${memory.site?.name ?? memory.mountain?.name ?? '山・聖地'}で撮影した記録写真`}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="text-iwa flex flex-col items-center gap-2 text-sm">
            <ImageIcon aria-hidden="true" className="size-10" />
            写真はありません
          </div>
        )}
      </div>
      <div className="p-5 sm:p-6">
        {memory.mountain && (
          <p className="text-secondary flex items-center gap-2 text-sm font-semibold">
            <Mountain aria-hidden="true" className="size-4" />
            {memory.mountain.name}
          </p>
        )}
        <h2 className="text-txt-main mt-2 text-xl font-bold">
          {memory.site?.name ?? memory.mountain?.name}
        </h2>
        <p className="text-txt-main/70 mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
          <span>記録日：{formatDate(memory.recordedAt)}</span>
          <span>{memory.site?.prefecture ?? memory.mountain?.prefecture}</span>
        </p>
        <p className="text-txt-main/80 mt-4 line-clamp-3 text-sm leading-7">
          {memory.caption?.trim() || 'コメントはありません。'}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {memory.site && (
            <Link
              href={`/sacred-places/${encodeURIComponent(memory.site.id)}`}
              className="bg-secondary text-txt-sub hover:bg-secondary/90 rounded-xl px-4 py-2.5 text-sm font-semibold"
            >
              聖地詳細を見る
            </Link>
          )}
          <button
            type="button"
            disabled={isDeleting}
            onClick={onDelete}
            className="border-momiji text-momiji hover:bg-momiji/10 inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            <Trash2 aria-hidden="true" className="size-4" />
            {isDeleting ? '削除中…' : '削除'}
          </button>
        </div>
      </div>
    </article>
  );
}

export function MemoriesPage() {
  const [memories, setMemories] = useState<MemoriesResponse | null>(null);
  const [summary, setSummary] = useState<MemoriesSummary | null>(null);
  const [yearMonth, setYearMonth] = useState('');
  const [sort, setSort] = useState<MemorySort>('desc');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [memoryToDelete, setMemoryToDelete] = useState<MemoryItem | null>(null);
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);

  const requestAll = useCallback(
    () =>
      Promise.all([
        fetchMemories({ yearMonth: yearMonth || undefined, sort, page, limit: PAGE_SIZE }),
        fetchMemoriesSummary(),
      ]),
    [page, sort, yearMonth],
  );

  const loadAll = useCallback(async () => {
    try {
      const [nextMemories, nextSummary] = await requestAll();
      setMemories(nextMemories);
      setSummary(nextSummary);
    } catch {
      setLoadError('記録を読み込めませんでした。時間をおいて再度お試しください。');
    } finally {
      setIsLoading(false);
    }
  }, [requestAll]);

  useEffect(() => {
    let active = true;

    requestAll()
      .then(([nextMemories, nextSummary]) => {
        if (!active) return;
        setMemories(nextMemories);
        setSummary(nextSummary);
      })
      .catch(() => {
        if (!active) return;
        setLoadError('記録を読み込めませんでした。時間をおいて再度お試しください。');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [requestAll]);

  function updateYearMonth(value: string) {
    setIsLoading(true);
    setLoadError('');
    setYearMonth(value);
    setPage(1);
  }

  function updateSort(value: MemorySort) {
    setIsLoading(true);
    setLoadError('');
    setSort(value);
    setPage(1);
  }

  function updatePage(nextPage: number) {
    setIsLoading(true);
    setLoadError('');
    setPage(nextPage);
  }

  function handleRetry() {
    setIsLoading(true);
    setLoadError('');
    void loadAll();
  }

  async function handleDelete() {
    if (!memoryToDelete || deletingPostId) return;
    const postId = memoryToDelete.postId;
    setDeletingPostId(postId);
    setDeleteError('');
    try {
      await deleteMemory(postId);
      setMemoryToDelete(null);
      if (memories?.items.length === 1 && page > 1) {
        setIsLoading(true);
        setPage((current) => current - 1);
      } else {
        await loadAll();
      }
    } catch {
      setDeleteError('記録を削除できませんでした。時間をおいてもう一度お試しください。');
      setMemoryToDelete(null);
    } finally {
      setDeletingPostId(null);
    }
  }

  const totalPages = memories ? Math.ceil(memories.totalCount / memories.limit) : 1;
  const isInitialEmpty = !yearMonth && summary?.recordCount === 0;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-secondary text-sm font-semibold">マイページ</p>
          <h1 className="text-txt-main mt-1 text-2xl font-bold sm:text-3xl">
            登山・聖地巡礼の記録
          </h1>
          <p className="text-txt-main/70 mt-2 text-sm">投稿した写真と思い出を振り返れます。</p>
        </div>
        <Link href="/mypage" className="text-secondary text-sm font-semibold">
          ← マイページへ
        </Link>
      </div>

      {isLoading ? (
        <MemoriesSkeleton />
      ) : loadError || !memories || !summary ? (
        <section
          role="alert"
          className="border-momiji/50 bg-momiji/10 mt-6 rounded-2xl border p-6 text-center"
        >
          <h2 className="text-txt-main font-semibold">記録を表示できません</h2>
          <p className="text-txt-main/80 mt-2 text-sm">{loadError}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="bg-momiji text-txt-main mt-4 rounded-lg px-4 py-2 text-sm font-semibold"
          >
            もう一度試す
          </button>
        </section>
      ) : (
        <>
          <SummaryCards summary={summary} />

          <section
            aria-label="記録の絞り込みと並び替え"
            className="bg-gray-light mt-7 rounded-2xl p-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-txt-main text-sm font-semibold">
                記録年月
                <input
                  type="month"
                  value={yearMonth}
                  onChange={(event) => updateYearMonth(event.target.value)}
                  className="border-gray-scale focus:border-secondary mt-2 block w-full rounded-xl border bg-white px-3 py-2.5 outline-none"
                />
              </label>
              <label className="text-txt-main text-sm font-semibold">
                並び順
                <select
                  value={sort}
                  onChange={(event) => updateSort(event.target.value as MemorySort)}
                  className="border-gray-scale focus:border-secondary mt-2 block w-full rounded-xl border bg-white px-3 py-2.5 outline-none"
                >
                  <option value="desc">新しい順</option>
                  <option value="asc">古い順</option>
                </select>
              </label>
            </div>
          </section>

          {deleteError && (
            <p role="alert" className="bg-momiji/10 text-txt-main mt-4 rounded-xl p-3 text-sm">
              {deleteError}
            </p>
          )}

          <section aria-label="記録一覧" className="mt-6">
            {memories.items.length > 0 ? (
              <div className="grid gap-5">
                {memories.items.map((memory) => (
                  <MemoryCard
                    key={memory.postId}
                    memory={memory}
                    isDeleting={deletingPostId === memory.postId}
                    onDelete={() => setMemoryToDelete(memory)}
                  />
                ))}
              </div>
            ) : isInitialEmpty ? (
              <div className="border-gray-scale bg-gray-light rounded-2xl border border-dashed p-8 text-center">
                <h2 className="text-txt-main font-semibold">
                  まだ登山・聖地巡礼の記録がありません
                </h2>
                <p className="text-txt-main/70 mt-2 text-sm">
                  山や聖地を訪れて、最初の写真を投稿してみましょう。
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <Link
                    href="/?focus=search"
                    className="bg-secondary text-txt-sub rounded-xl px-4 py-2.5 text-sm font-semibold"
                  >
                    山を探す
                  </Link>
                  <Link
                    href="/?focus=map"
                    className="border-secondary text-secondary rounded-xl border px-4 py-2.5 text-sm font-semibold"
                  >
                    地図から聖地を探す
                  </Link>
                </div>
              </div>
            ) : (
              <div className="border-gray-scale bg-gray-light rounded-2xl border border-dashed p-8 text-center">
                <h2 className="text-txt-main font-semibold">条件に一致する記録がありません</h2>
                <button
                  type="button"
                  onClick={() => updateYearMonth('')}
                  className="text-secondary mt-4 text-sm font-semibold underline"
                >
                  絞り込みを解除
                </button>
              </div>
            )}
          </section>

          {memories.totalCount > 0 && totalPages > 1 && (
            <nav
              aria-label="記録一覧のページ"
              className="mt-7 flex items-center justify-center gap-4"
            >
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updatePage(page - 1)}
                className="border-gray-scale rounded-xl border px-4 py-2 disabled:opacity-40"
              >
                前へ
              </button>
              <span className="text-txt-main text-sm">
                {page} / {totalPages}ページ
              </span>
              <button
                type="button"
                disabled={!memories.hasNext}
                onClick={() => updatePage(page + 1)}
                className="border-gray-scale rounded-xl border px-4 py-2 disabled:opacity-40"
              >
                次へ
              </button>
            </nav>
          )}
        </>
      )}

      <ConfirmDialog
        open={memoryToDelete !== null}
        title="この記録を削除しますか？"
        description="削除した記録は一覧とサマリーに表示されなくなります。この操作は取り消せません。"
        busy={deletingPostId !== null}
        onClose={() => setMemoryToDelete(null)}
        onConfirm={() => void handleDelete()}
      />
    </main>
  );
}
