'use client';

import { EmptyState, ErrorState, LoadingState } from '@/components/community/CommunityAsyncState';
import { PublicProfileDialog } from '@/components/community/PublicProfileDialog';
import { UserAvatar } from '@/components/community/UserAvatar';
import { communityApi, communityErrorMessage } from '@/lib/api/community';
import {
  COMMUNITY_PAGE_SIZE,
  COMMUNITY_SAFETY_NOTICE,
  formatCommunityDate,
  THREAD_STATUS_LABELS,
} from '@/lib/community/constants';
import type { CommunityAuthor, PaginatedResponse, ThreadSummary } from '@/types/community';
import { MessageCircle, Mountain, Plus, Search } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';

export function CommunityListPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryKey = searchParams.toString();
  const [result, setResult] = useState<PaginatedResponse<ThreadSummary> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profileAuthor, setProfileAuthor] = useState<CommunityAuthor | null>(null);

  const load = useCallback(async () => {
    const current = new URLSearchParams(queryKey);
    const createdFrom = current.get('createdFrom') || undefined;
    const createdTo = current.get('createdTo') || undefined;
    try {
      const response = await communityApi.findThreads({
        keyword: current.get('keyword') || undefined,
        status: (current.get('status') as 'open' | 'closed' | null) || undefined,
        mountainId: current.get('mountainId') || undefined,
        createdFrom: createdFrom ? `${createdFrom}T00:00:00.000Z` : undefined,
        createdTo: createdTo ? `${createdTo}T23:59:59.999Z` : undefined,
        page: Number(current.get('page') || 1),
        limit: COMMUNITY_PAGE_SIZE,
      });
      setResult(response);
      setError(null);
    } catch (reason) {
      setError(communityErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, [queryKey]);

  useEffect(() => {
    let active = true;
    const current = new URLSearchParams(queryKey);
    const createdFrom = current.get('createdFrom') || undefined;
    const createdTo = current.get('createdTo') || undefined;
    communityApi
      .findThreads({
        keyword: current.get('keyword') || undefined,
        status: (current.get('status') as 'open' | 'closed' | null) || undefined,
        mountainId: current.get('mountainId') || undefined,
        createdFrom: createdFrom ? `${createdFrom}T00:00:00.000Z` : undefined,
        createdTo: createdTo ? `${createdTo}T23:59:59.999Z` : undefined,
        page: Number(current.get('page') || 1),
        limit: COMMUNITY_PAGE_SIZE,
      })
      .then((response) => {
        if (active) {
          setResult(response);
          setError(null);
        }
      })
      .catch((reason: unknown) => {
        if (active) setError(communityErrorMessage(reason));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [queryKey]);

  function retry() {
    setLoading(true);
    setError(null);
    void load();
  }

  function submitFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    ['keyword', 'status', 'mountainId', 'createdFrom', 'createdTo'].forEach((name) => {
      const value = String(form.get(name) || '').trim();
      if (value) next.set(name, value);
    });
    router.push(`${pathname}${next.size ? `?${next}` : ''}`);
  }

  function goToPage(page: number) {
    const next = new URLSearchParams(queryKey);
    if (page <= 1) next.delete('page');
    else next.set('page', String(page));
    router.push(`${pathname}${next.size ? `?${next}` : ''}`);
  }

  return (
    <section className="px-4 pb-12 sm:px-6">
      <div className="from-primary/50 to-accent/30 rounded-3xl bg-gradient-to-br p-6 shadow-sm">
        <p className="text-secondary text-sm font-semibold">山の知恵を、次の誰かへ</p>
        <h1 className="mt-2 text-3xl font-bold">コミュニティ</h1>
        <p className="mt-3 text-sm leading-7">
          登山や聖地巡礼について、みんなで情報交換しましょう。
        </p>
        <Link
          href="/community/new"
          className="bg-secondary text-txt-sub mt-5 inline-flex items-center gap-2 rounded-full px-5 py-3 font-semibold"
        >
          <Plus className="size-5" />
          スレッドを作成
        </Link>
      </div>

      <aside className="border-accent bg-accent/15 mt-5 rounded-2xl border p-4 text-sm leading-6">
        <strong>安全に関するご案内</strong>
        <p className="mt-1">{COMMUNITY_SAFETY_NOTICE}</p>
      </aside>

      <form
        onSubmit={submitFilters}
        className="mt-6 space-y-4 rounded-3xl bg-white p-5 shadow-sm"
        aria-label="スレッド検索"
      >
        <div>
          <label htmlFor="community-keyword" className="text-sm font-semibold">
            キーワード
          </label>
          <div className="relative mt-1">
            <Search className="text-iwa absolute top-3 left-3 size-5" aria-hidden="true" />
            <input
              id="community-keyword"
              name="keyword"
              defaultValue={searchParams.get('keyword') ?? ''}
              className="border-gray-scale w-full rounded-xl border py-2.5 pr-3 pl-10"
              placeholder="タイトル・本文から検索"
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">
            状態
            <select
              name="status"
              defaultValue={searchParams.get('status') ?? ''}
              className="border-gray-scale mt-1 block w-full rounded-xl border p-2.5 font-normal"
            >
              <option value="">すべて</option>
              <option value="open">受付中</option>
              <option value="closed">受付終了</option>
            </select>
          </label>
          <label className="text-sm font-semibold">
            山ID
            <input
              name="mountainId"
              defaultValue={searchParams.get('mountainId') ?? ''}
              className="border-gray-scale mt-1 block w-full rounded-xl border p-2.5 font-normal"
              placeholder="山のUUID"
            />
          </label>
          <label className="text-sm font-semibold">
            作成日（開始）
            <input
              type="date"
              name="createdFrom"
              defaultValue={searchParams.get('createdFrom') ?? ''}
              className="border-gray-scale mt-1 block w-full rounded-xl border p-2.5 font-normal"
            />
          </label>
          <label className="text-sm font-semibold">
            作成日（終了）
            <input
              type="date"
              name="createdTo"
              defaultValue={searchParams.get('createdTo') ?? ''}
              className="border-gray-scale mt-1 block w-full rounded-xl border p-2.5 font-normal"
            />
          </label>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="submit"
            className="bg-secondary text-txt-sub min-h-11 rounded-xl px-5 py-2.5 text-center font-semibold"
          >
            検索する
          </button>
          <Link
            href={pathname}
            className="border-gray-scale min-h-11 rounded-xl border px-5 py-2.5 text-center"
          >
            条件をクリア
          </Link>
        </div>
      </form>

      <div className="mt-7 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-secondary text-sm font-semibold">最新コメント順</p>
          <h2 className="text-2xl font-bold">スレッド一覧</h2>
        </div>
        {result && <p className="text-iwa text-sm">全{result.totalCount}件</p>}
      </div>
      <div className="mt-4 space-y-4">
        {loading && <LoadingState title="スレッドを読み込んでいます" />}
        {error && (
          <ErrorState title="スレッドを取得できませんでした" description={error} onRetry={retry} />
        )}
        {!loading && !error && result?.items.length === 0 && (
          <EmptyState
            title="スレッドがありません"
            description="検索条件を変えるか、新しいスレッドを作成してください。"
          />
        )}
        {result?.items.map((thread) => (
          <article key={thread.id} className="rounded-3xl bg-white p-5 shadow-sm">
            <div className="flex gap-3">
              <UserAvatar author={thread.author} onOpenProfile={setProfileAuthor} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{thread.author.nickname}</span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs ${thread.status === 'open' ? 'bg-primary/40 text-secondary' : 'bg-gray-light text-iwa'}`}
                  >
                    {THREAD_STATUS_LABELS[thread.status]}
                  </span>
                </div>
                <p className="text-iwa mt-1 text-xs">{formatCommunityDate(thread.createdAt)}</p>
              </div>
            </div>
            <Link href={`/community/${thread.id}`} className="group mt-4 block">
              <h3 className="group-hover:text-secondary text-xl font-bold">{thread.title}</h3>
              <p className="mt-2 line-clamp-3 text-sm leading-7 whitespace-pre-wrap">
                {thread.description || '本文はありません。'}
              </p>
            </Link>
            {thread.mountain && (
              <p className="text-secondary mt-3 flex items-center gap-1 text-sm">
                <Mountain className="size-4" />
                {thread.mountain.name}（{thread.mountain.prefecture}・{thread.mountain.elevation}m）
              </p>
            )}
            <div className="text-iwa mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-xs">
              <span className="flex items-center gap-1">
                <MessageCircle className="size-4" />
                {thread.commentCount}件
              </span>
              <span>最終コメント {formatCommunityDate(thread.lastCommentedAt)}</span>
            </div>
          </article>
        ))}
      </div>
      {result && result.totalCount > 0 && (
        <nav
          aria-label="スレッド一覧のページ"
          className="mt-6 flex items-center justify-center gap-4"
        >
          <button
            type="button"
            disabled={result.page <= 1}
            onClick={() => goToPage(result.page - 1)}
            className="border-gray-scale rounded-xl border px-4 py-2 disabled:opacity-40"
          >
            前へ
          </button>
          <span>{result.page}ページ</span>
          <button
            type="button"
            disabled={!result.hasNext}
            onClick={() => goToPage(result.page + 1)}
            className="border-gray-scale rounded-xl border px-4 py-2 disabled:opacity-40"
          >
            次へ
          </button>
        </nav>
      )}
      <PublicProfileDialog
        key={profileAuthor?.userId ?? 'closed'}
        author={profileAuthor}
        onClose={() => setProfileAuthor(null)}
      />
    </section>
  );
}
