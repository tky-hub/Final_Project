'use client';

import { EmptyState, ErrorState, LoadingState } from '@/components/community/CommunityAsyncState';
import { ConfirmDialog } from '@/components/community/ConfirmDialog';
import { PublicProfileDialog } from '@/components/community/PublicProfileDialog';
import { UserAvatar } from '@/components/community/UserAvatar';
import { communityApi, CommunityApiError, communityErrorMessage } from '@/lib/api/community';
import { fetchMountainSacredPlaces } from '@/lib/api/favorites';
import {
  COMMUNITY_PAGE_SIZE,
  formatCommunityDate,
  THREAD_STATUS_LABELS,
} from '@/lib/community/constants';
import { authClient } from '@/lib/auth-client';
import type {
  CommentItem,
  CommunityAuthor,
  PaginatedResponse,
  ThreadDetail,
} from '@/types/community';
import type { MypageSessionUser } from '@/types/mypage';
import type { RelatedSacredPlace } from '@/types/favorite';
import {
  AlertTriangle,
  ArrowLeft,
  Flag,
  MessageCircle,
  Mountain,
  Pencil,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';

export function CommunityDetailPage({ threadId }: { threadId: string }) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const currentUser = session?.user as MypageSessionUser | undefined;
  const [thread, setThread] = useState<ThreadDetail | null>(null);
  const [comments, setComments] = useState<PaginatedResponse<CommentItem> | null>(null);
  const [commentPage, setCommentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [profileAuthor, setProfileAuthor] = useState<CommunityAuthor | null>(null);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [commentActionBusy, setCommentActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [threadDeleteOpen, setThreadDeleteOpen] = useState(false);
  const [commentToDelete, setCommentToDelete] = useState<CommentItem | null>(null);
  const [relatedSacredPlaces, setRelatedSacredPlaces] = useState<{
    mountainId: string;
    sites: RelatedSacredPlace[];
  }>({ mountainId: '', sites: [] });

  const loadThread = useCallback(async () => {
    try {
      const response = await communityApi.findThread(threadId);
      setThread(response);
      setError(null);
      setNotFound(false);
    } catch (reason) {
      if (reason instanceof CommunityApiError && reason.status === 404) setNotFound(true);
      else setError(communityErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, [threadId]);

  const loadComments = useCallback(async () => {
    try {
      const response = await communityApi.findComments(threadId, commentPage, COMMUNITY_PAGE_SIZE);
      setComments(response);
      setCommentsError(null);
    } catch (reason) {
      setCommentsError(communityErrorMessage(reason));
    }
  }, [commentPage, threadId]);

  useEffect(() => {
    let active = true;
    communityApi
      .findThread(threadId)
      .then((response) => {
        if (active) {
          setThread(response);
          setError(null);
          setNotFound(false);
        }
      })
      .catch((reason: unknown) => {
        if (!active) return;
        if (reason instanceof CommunityApiError && reason.status === 404) setNotFound(true);
        else setError(communityErrorMessage(reason));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [threadId]);

  useEffect(() => {
    let active = true;
    communityApi
      .findComments(threadId, commentPage, COMMUNITY_PAGE_SIZE)
      .then((response) => {
        if (active) {
          setComments(response);
          setCommentsError(null);
        }
      })
      .catch((reason: unknown) => {
        if (active) setCommentsError(communityErrorMessage(reason));
      });
    return () => {
      active = false;
    };
  }, [commentPage, threadId]);

  useEffect(() => {
    const mountainId = thread?.mountain?.id;
    if (!mountainId) return;

    let active = true;
    fetchMountainSacredPlaces(mountainId)
      .then(({ sites }) => {
        if (active) setRelatedSacredPlaces({ mountainId, sites });
      })
      .catch(() => {
        if (active) setRelatedSacredPlaces({ mountainId, sites: [] });
      });

    return () => {
      active = false;
    };
  }, [thread?.mountain?.id]);

  function retryThread() {
    setLoading(true);
    setError(null);
    setNotFound(false);
    void loadThread();
  }

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!content.trim() || content.trim().length > 1000) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await communityApi.createComment(threadId, content.trim());
      setContent('');
      const nextPage = Math.max(
        1,
        Math.ceil(((comments?.totalCount ?? 0) + 1) / COMMUNITY_PAGE_SIZE),
      );
      setCommentPage(nextPage);
      if (nextPage === commentPage) await loadComments();
      await loadThread();
    } catch (reason) {
      setSubmitError(communityErrorMessage(reason));
    } finally {
      setSubmitting(false);
    }
  }

  function conflictMessage(reason: unknown): string {
    return reason instanceof CommunityApiError && reason.status === 409
      ? '他の操作によって更新されています。最新の内容を読み込み、もう一度お試しください。'
      : communityErrorMessage(reason);
  }

  function beginCommentEdit(comment: CommentItem) {
    setEditingCommentId(comment.id);
    setEditingContent(comment.content);
    setActionError(null);
  }

  async function saveComment(comment: CommentItem) {
    const value = editingContent.trim();
    if (!value || value.length > 1000 || commentActionBusy) return;
    setCommentActionBusy(true);
    setActionError(null);
    try {
      await communityApi.updateComment(comment.id, {
        content: value,
        updatedAt: comment.updatedAt,
      });
      setEditingCommentId(null);
      await Promise.all([loadComments(), loadThread()]);
    } catch (reason) {
      setActionError(conflictMessage(reason));
    } finally {
      setCommentActionBusy(false);
    }
  }

  async function deleteComment() {
    if (!commentToDelete || commentActionBusy) return;
    setCommentActionBusy(true);
    setActionError(null);
    try {
      await communityApi.removeComment(commentToDelete.id);
      setCommentToDelete(null);
      await Promise.all([loadComments(), loadThread()]);
    } catch (reason) {
      setActionError(conflictMessage(reason));
    } finally {
      setCommentActionBusy(false);
    }
  }

  async function deleteThread() {
    if (commentActionBusy) return;
    setCommentActionBusy(true);
    setActionError(null);
    try {
      await communityApi.removeThread(threadId);
      router.push('/community');
    } catch (reason) {
      setActionError(conflictMessage(reason));
      setThreadDeleteOpen(false);
    } finally {
      setCommentActionBusy(false);
    }
  }

  if (loading) return <LoadingState title="スレッドを読み込んでいます" />;
  if (notFound)
    return (
      <div className="px-4 pb-12">
        <ErrorState
          title="スレッドが見つかりません"
          description="削除されたか、URLが正しくない可能性があります。"
        />
        <Link href="/community" className="text-secondary mt-5 inline-block underline">
          一覧へ戻る
        </Link>
      </div>
    );
  if (error || !thread)
    return (
      <div className="px-4 pb-12">
        <ErrorState
          title="スレッドを取得できませんでした"
          description={error ?? undefined}
          onRetry={retryThread}
        />
      </div>
    );

  const isOwner = currentUser?.id === thread.author.userId;
  return (
    <article className="px-4 pb-12 sm:px-6">
      <Link
        href="/community"
        className="text-secondary inline-flex items-center gap-2 text-sm font-semibold"
      >
        <ArrowLeft className="size-4" />
        スレッド一覧へ
      </Link>
      <section className="mt-4 rounded-3xl bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start gap-3 sm:gap-4">
          <UserAvatar author={thread.author} onOpenProfile={setProfileAuthor} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="font-bold">{thread.author.nickname}</p>
            <p className="text-iwa mt-1 text-xs">
              投稿 {formatCommunityDate(thread.createdAt)}／更新{' '}
              {formatCommunityDate(thread.updatedAt)}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-3 py-1 text-xs ${thread.status === 'open' ? 'bg-primary/40 text-secondary' : 'bg-gray-light text-iwa'}`}
          >
            {THREAD_STATUS_LABELS[thread.status]}
          </span>
        </div>
        <h1 className="mt-6 text-2xl leading-10 font-bold">{thread.title}</h1>
        {thread.mountain && (
          <div className="mt-3">
            <p className="text-secondary flex items-center gap-2 text-sm">
              <Mountain className="size-5" />
              {thread.mountain.name}（{thread.mountain.prefecture}・標高
              {thread.mountain.elevation}m）
            </p>
            {relatedSacredPlaces.mountainId === thread.mountain.id &&
              relatedSacredPlaces.sites.length > 0 && (
                <nav aria-label={`${thread.mountain.name}に関連する聖地`} className="mt-3">
                  <p className="text-iwa text-xs font-semibold">関連する聖地</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {relatedSacredPlaces.sites.map((site) => (
                      <Link
                        key={site.id}
                        href={`/sacred-places/${encodeURIComponent(site.id)}`}
                        className="border-secondary text-secondary rounded-full border px-3 py-1.5 text-xs font-semibold"
                      >
                        {site.name}
                      </Link>
                    ))}
                  </div>
                </nav>
              )}
          </div>
        )}
        <p className="mt-5 text-sm leading-8 whitespace-pre-wrap">
          {thread.description || '本文はありません。'}
        </p>
        <div className="mt-6 flex flex-wrap gap-3 border-t pt-4">
          {isOwner ? (
            <>
              <Link
                href={`/community/${thread.id}/edit`}
                className="border-secondary text-secondary inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-sm"
              >
                <Pencil className="size-4" />
                編集
              </Link>
              <button
                type="button"
                onClick={() => setThreadDeleteOpen(true)}
                className="border-momiji text-momiji inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-sm"
              >
                <Trash2 className="size-4" />
                削除
              </button>
            </>
          ) : (
            <Link
              href={`/community/reports/new?targetType=thread&targetId=${thread.id}`}
              className="text-iwa inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-sm"
            >
              <Flag className="size-4" />
              通報
            </Link>
          )}
        </div>
      </section>

      <aside className="border-accent bg-accent/15 mt-4 rounded-2xl border p-4 text-sm leading-6">
        <p className="flex items-center gap-2 font-bold">
          <AlertTriangle className="size-5" />
          安全に関するご案内
        </p>
        <p className="mt-1">{thread.safetyNotice}</p>
      </aside>

      <section className="mt-8" aria-labelledby="comments-heading">
        {actionError && (
          <div className="mb-4">
            <ErrorState
              title="操作を完了できませんでした"
              description={actionError}
              onRetry={() => {
                setActionError(null);
                void Promise.all([loadComments(), loadThread()]);
              }}
            />
          </div>
        )}
        <div className="flex items-center justify-between">
          <h2 id="comments-heading" className="flex items-center gap-2 text-2xl font-bold">
            <MessageCircle className="size-6" />
            コメント
          </h2>
          <span className="text-iwa text-sm">{thread.commentCount}件</span>
        </div>
        <form onSubmit={submitComment} className="mt-4 rounded-3xl bg-white p-5 shadow-sm">
          <label htmlFor="comment-content" className="font-semibold">
            コメントを投稿
          </label>
          <textarea
            id="comment-content"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={1000}
            disabled={thread.status === 'closed' || submitting}
            rows={4}
            className="border-gray-scale disabled:bg-gray-light mt-2 w-full resize-y rounded-xl border p-3"
            placeholder={
              thread.status === 'closed'
                ? 'このスレッドは受付を終了しています。'
                : '相手を尊重したコメントを入力してください'
            }
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <span className="text-iwa text-xs">{content.length}/1000文字</span>
            <button
              type="submit"
              disabled={thread.status === 'closed' || submitting || !content.trim()}
              className="bg-secondary text-txt-sub rounded-xl px-5 py-2.5 font-semibold disabled:opacity-40"
            >
              {submitting ? '送信中…' : '投稿する'}
            </button>
          </div>
          {submitError && (
            <p role="alert" className="text-momiji mt-3 text-sm">
              {submitError}
            </p>
          )}
        </form>

        <div className="mt-5 space-y-3">
          {commentsError && (
            <ErrorState
              title="コメントを取得できませんでした"
              description={commentsError}
              onRetry={() => void loadComments()}
            />
          )}
          {comments?.items.length === 0 && (
            <EmptyState
              title="コメントはまだありません"
              description="最初のコメントを投稿してみましょう。"
            />
          )}
          {comments?.items.map((comment) => {
            const ownsComment = currentUser?.id === comment.author.userId;
            const editing = editingCommentId === comment.id;
            return (
              <article key={comment.id} className="rounded-2xl bg-white p-4 shadow-sm">
                <div className="flex gap-3">
                  <UserAvatar author={comment.author} onOpenProfile={setProfileAuthor} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">{comment.author.nickname}</p>
                    <p className="text-iwa text-xs">{formatCommunityDate(comment.createdAt)}</p>
                  </div>
                  {ownsComment ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        aria-label="コメントを編集"
                        onClick={() => beginCommentEdit(comment)}
                        className="text-secondary p-2"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="コメントを削除"
                        onClick={() => setCommentToDelete(comment)}
                        className="text-momiji p-2"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  ) : (
                    <Link
                      href={`/community/reports/new?targetType=comment&targetId=${comment.id}`}
                      aria-label="コメントを通報"
                      className="text-iwa p-2"
                    >
                      <Flag className="size-4" />
                    </Link>
                  )}
                </div>
                {editing ? (
                  <div className="mt-3">
                    <label htmlFor={`comment-edit-${comment.id}`} className="sr-only">
                      コメント内容を編集
                    </label>
                    <textarea
                      id={`comment-edit-${comment.id}`}
                      value={editingContent}
                      onChange={(event) => setEditingContent(event.target.value)}
                      maxLength={1000}
                      rows={4}
                      disabled={commentActionBusy}
                      className="border-gray-scale bg-bg text-txt-main focus:border-secondary focus:ring-primary/50 w-full resize-y rounded-xl border p-3 outline-none focus:ring-2"
                    />
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-txt-main/60 text-xs">
                        {editingContent.length}/1000文字
                      </span>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={commentActionBusy}
                          onClick={() => setEditingCommentId(null)}
                          className="border-gray-scale rounded-xl border px-3 py-2 text-sm"
                        >
                          キャンセル
                        </button>
                        <button
                          type="button"
                          disabled={commentActionBusy || !editingContent.trim()}
                          onClick={() => void saveComment(comment)}
                          className="bg-accent text-txt-main rounded-xl px-3 py-2 text-sm font-semibold disabled:opacity-50"
                        >
                          {commentActionBusy ? '保存中…' : '保存する'}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-sm leading-7 whitespace-pre-wrap">{comment.content}</p>
                )}
              </article>
            );
          })}
        </div>
        {comments && comments.totalCount > 0 && (
          <nav
            aria-label="コメント一覧のページ"
            className="mt-5 flex items-center justify-center gap-4"
          >
            <button
              type="button"
              disabled={comments.page <= 1}
              onClick={() => setCommentPage((page) => page - 1)}
              className="border-gray-scale rounded-xl border px-4 py-2 disabled:opacity-40"
            >
              前へ
            </button>
            <span>{comments.page}ページ</span>
            <button
              type="button"
              disabled={!comments.hasNext}
              onClick={() => setCommentPage((page) => page + 1)}
              className="border-gray-scale rounded-xl border px-4 py-2 disabled:opacity-40"
            >
              次へ
            </button>
          </nav>
        )}
      </section>
      <PublicProfileDialog
        key={profileAuthor?.userId ?? 'closed'}
        author={profileAuthor}
        onClose={() => setProfileAuthor(null)}
      />
      <ConfirmDialog
        open={threadDeleteOpen}
        title="スレッドを削除しますか？"
        description="スレッドと関連コメントは通常の一覧から表示されなくなります。この操作は取り消せません。"
        busy={commentActionBusy}
        onClose={() => setThreadDeleteOpen(false)}
        onConfirm={() => void deleteThread()}
      />
      <ConfirmDialog
        open={commentToDelete !== null}
        title="コメントを削除しますか？"
        description="削除したコメントは元に戻せません。"
        busy={commentActionBusy}
        onClose={() => setCommentToDelete(null)}
        onConfirm={() => void deleteComment()}
      />
    </article>
  );
}
