'use client';

import { CommunityApiError, communityApi, communityErrorMessage } from '@/lib/api/community';
import type { ThreadDetail } from '@/types/community';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';

type FieldErrors = Partial<Record<'title' | 'description' | 'mountainId', string>>;
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function ThreadForm({
  mode,
  thread,
  initialMountainId = '',
}: {
  mode: 'create' | 'edit';
  thread?: ThreadDetail;
  initialMountainId?: string;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(thread?.title ?? '');
  const [description, setDescription] = useState(thread?.description ?? '');
  const [mountainId, setMountainId] = useState(thread?.mountain?.id ?? initialMountainId);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validate(): boolean {
    const next: FieldErrors = {};
    if (!title.trim()) next.title = 'タイトルを入力してください。';
    else if (title.trim().length > 100) next.title = 'タイトルは100文字以内で入力してください。';
    if (description.length > 5000) next.description = '説明は5,000文字以内で入力してください。';
    if (mountainId.trim() && !UUID_V4.test(mountainId.trim())) {
      next.mountainId = '山IDはUUID形式で入力してください。';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !validate()) return;
    setSubmitting(true);
    setFormError(null);
    const input = {
      title: title.trim(),
      description: description.trim() || null,
      mountainId: mountainId.trim() || null,
    };
    try {
      const saved =
        mode === 'create'
          ? await communityApi.createThread(input)
          : await communityApi.updateThread(thread!.id, { ...input, updatedAt: thread!.updatedAt });
      router.push(`/community/${saved.id}`);
    } catch (reason) {
      if (reason instanceof CommunityApiError && reason.status === 409) {
        setFormError('他の操作によって更新されています。再読み込みしてやり直してください。');
      } else {
        setFormError(communityErrorMessage(reason));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="border-gray-scale bg-gray-light rounded-3xl border p-6 shadow-sm sm:p-8"
    >
      <p className="text-secondary text-sm font-semibold">
        {mode === 'create' ? '新しい話題' : 'スレッド編集'}
      </p>
      <h1 className="text-txt-main mt-1 text-2xl font-bold">
        {mode === 'create' ? 'スレッドを作成' : '投稿内容を編集'}
      </h1>

      <label className="text-txt-main mt-6 block text-sm font-semibold" htmlFor="thread-title">
        タイトル <span className="text-momiji">必須</span>
      </label>
      <input
        id="thread-title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        maxLength={100}
        aria-invalid={Boolean(errors.title)}
        aria-describedby={errors.title ? 'thread-title-error' : 'thread-title-count'}
        className="border-gray-scale bg-bg text-txt-main focus:border-secondary focus:ring-primary/50 mt-2 w-full rounded-xl border px-3 py-2.5 outline-none focus:ring-2"
      />
      <span id="thread-title-count" className="text-txt-main/60 mt-1 block text-right text-xs">
        {title.length}/100文字
      </span>
      {errors.title && (
        <p id="thread-title-error" role="alert" className="text-momiji mt-1 text-sm">
          {errors.title}
        </p>
      )}

      <label
        className="text-txt-main mt-5 block text-sm font-semibold"
        htmlFor="thread-description"
      >
        説明（任意）
      </label>
      <textarea
        id="thread-description"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        maxLength={5000}
        rows={9}
        aria-invalid={Boolean(errors.description)}
        className="border-gray-scale bg-bg text-txt-main focus:border-secondary focus:ring-primary/50 mt-2 w-full resize-y rounded-xl border p-3 outline-none focus:ring-2"
      />
      <span className="text-txt-main/60 mt-1 block text-right text-xs">
        {description.length}/5000文字
      </span>
      {errors.description && (
        <p role="alert" className="text-momiji mt-1 text-sm">
          {errors.description}
        </p>
      )}

      <label className="text-txt-main mt-5 block text-sm font-semibold" htmlFor="thread-mountain">
        関連する山ID（任意）
      </label>
      <input
        id="thread-mountain"
        value={mountainId}
        onChange={(event) => setMountainId(event.target.value)}
        aria-invalid={Boolean(errors.mountainId)}
        placeholder="山を指定しない場合は空欄"
        className="border-gray-scale bg-bg text-txt-main focus:border-secondary focus:ring-primary/50 mt-2 w-full rounded-xl border px-3 py-2.5 outline-none focus:ring-2"
      />
      <p className="text-txt-main/60 mt-1 text-xs">
        聖地画面から移動した場合は、対応する山IDを引き継ぎます。
      </p>
      {errors.mountainId && (
        <p role="alert" className="text-momiji mt-1 text-sm">
          {errors.mountainId}
        </p>
      )}

      {formError && (
        <p
          role="alert"
          className="border-momiji/50 bg-momiji/10 text-txt-main mt-5 rounded-xl border p-3 text-sm"
        >
          {formError}
        </p>
      )}
      <div className="mt-7 flex justify-end gap-3">
        <Link
          href={thread ? `/community/${thread.id}` : '/community'}
          className="border-gray-scale text-txt-main rounded-xl border px-5 py-3 hover:bg-white"
        >
          キャンセル
        </Link>
        <button
          type="submit"
          disabled={submitting}
          className="bg-accent text-txt-main hover:bg-accent-yellow rounded-xl px-5 py-3 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? '保存中…' : mode === 'create' ? '作成する' : '保存する'}
        </button>
      </div>
    </form>
  );
}
