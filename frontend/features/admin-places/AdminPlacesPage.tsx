'use client';

import { FeedbackMessage } from '@/components/FeedbackMessage';
import { MountainForm } from '@/features/admin-places/MountainForm';
import { SacredPlaceForm } from '@/features/admin-places/SacredPlaceForm';
import { PlaceRequestsPanel } from '@/features/admin-places/PlaceRequestsPanel';
import { adminPlacesApi, adminPlacesErrorMessage } from '@/lib/api/admin-places';
import { authClient } from '@/lib/auth-client';
import type {
  AdminCategory,
  AdminMountain,
  AdminSacredPlace,
  MountainInput,
  SacredPlaceInput,
  SaveResult,
} from '@/types/admin-place';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState, useSyncExternalStore } from 'react';

type Tab = 'mountains' | 'sacred-places';
type Editor =
  | { type: 'mountain'; item?: AdminMountain }
  | { type: 'sacred-place'; item?: AdminSacredPlace }
  | null;
type SessionWithRole = { user?: { role?: string } };

function formatUpdatedAt(value: string) {
  return new Intl.DateTimeFormat('ja-JP', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(value),
  );
}

function warningText<T>(result: SaveResult<T>) {
  const candidates = result.warnings.flatMap((warning) => warning.candidates);
  return candidates.length
    ? ` 重複候補: ${candidates.map((candidate) => `${candidate.name}（${candidate.prefecture}）`).join('、')}`
    : '';
}

export function AdminPlacesPage() {
  const mounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const role = (session as SessionWithRole | null)?.user?.role;
  const [tab, setTab] = useState<Tab>('mountains');
  const [keyword, setKeyword] = useState('');
  const [mountains, setMountains] = useState<AdminMountain[]>([]);
  const [places, setPlaces] = useState<AdminSacredPlace[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [editor, setEditor] = useState<Editor>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null,
  );

  const loadData = useCallback(async (search = '') => {
    setLoading(true);
    setFeedback(null);
    try {
      const [mountainItems, sacredPlaceItems, categoryItems] = await Promise.all([
        adminPlacesApi.findMountains(search),
        adminPlacesApi.findSacredPlaces(search),
        adminPlacesApi.findCategories(),
      ]);
      setMountains(mountainItems);
      setPlaces(sacredPlaceItems);
      setCategories(categoryItems);
    } catch (error) {
      setFeedback({ tone: 'error', message: adminPlacesErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!sessionPending && !session) {
      router.replace('/sign-in?next=%2Fadmin%2Fplaces');
      return;
    }
    if (!sessionPending && role === 'admin') {
      const loadTimer = window.setTimeout(() => void loadData(), 0);
      return () => window.clearTimeout(loadTimer);
    }
  }, [loadData, role, router, session, sessionPending]);

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void loadData(keyword);
  };
  const saveMountain = async (input: MountainInput) => {
    setSaving(true);
    setFeedback(null);
    try {
      const result =
        editor?.type === 'mountain' && editor.item
          ? await adminPlacesApi.updateMountain(editor.item.id, input)
          : await adminPlacesApi.createMountain(input);
      setEditor(null);
      await loadData(keyword);
      setFeedback({
        tone: 'success',
        message: `山「${result.data.name}」を保存しました。${warningText(result)}`,
      });
    } catch (error) {
      setFeedback({ tone: 'error', message: adminPlacesErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  };
  const saveSacredPlace = async (input: SacredPlaceInput) => {
    setSaving(true);
    setFeedback(null);
    try {
      const result =
        editor?.type === 'sacred-place' && editor.item
          ? await adminPlacesApi.updateSacredPlace(editor.item.id, input)
          : await adminPlacesApi.createSacredPlace(input);
      setEditor(null);
      await loadData(keyword);
      setFeedback({
        tone: 'success',
        message: `聖地「${result.data.name}」を保存しました。${warningText(result)}`,
      });
    } catch (error) {
      setFeedback({ tone: 'error', message: adminPlacesErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  };

  if (!mounted || sessionPending || (!session && !role))
    return (
      <p role="status" className="p-6 text-center">
        権限を確認しています…
      </p>
    );
  if (role !== 'admin')
    return (
      <section className="mx-4 rounded-3xl bg-white p-8 text-center shadow-sm">
        <p className="text-momiji text-sm font-medium">403 Forbidden</p>
        <h1 className="font-zen-antique-soft mt-2 text-2xl">管理者専用の画面です</h1>
        <p className="text-iwa mt-3">この画面を表示する権限がありません。</p>
        <Link
          href="/"
          className="bg-secondary text-txt-sub mt-6 inline-block rounded-full px-6 py-2.5"
        >
          Homeへ戻る
        </Link>
      </section>
    );

  if (editor?.type === 'mountain')
    return (
      <div className="px-4 pb-10">
        <MountainForm
          key={editor.item?.id ?? 'new'}
          mountain={editor.item}
          saving={saving}
          onCancel={() => setEditor(null)}
          onSave={saveMountain}
        />
        {feedback?.tone === 'error' && (
          <div className="mt-4">
            <FeedbackMessage tone="error">{feedback.message}</FeedbackMessage>
          </div>
        )}
      </div>
    );
  if (editor?.type === 'sacred-place')
    return (
      <div className="px-4 pb-10">
        <SacredPlaceForm
          key={editor.item?.id ?? 'new'}
          place={editor.item}
          categories={categories}
          mountains={mountains}
          saving={saving}
          onCancel={() => setEditor(null)}
          onSave={saveSacredPlace}
        />
        {feedback?.tone === 'error' && (
          <div className="mt-4">
            <FeedbackMessage tone="error">{feedback.message}</FeedbackMessage>
          </div>
        )}
      </div>
    );

  const items = tab === 'mountains' ? mountains : places;
  return (
    <section className="mx-auto w-full max-w-5xl px-3 pb-10 sm:px-4">
      <PlaceRequestsPanel />
      <div className="rounded-3xl bg-white p-5 shadow-sm md:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-secondary text-sm font-medium">運営管理</p>
            <h1 className="font-zen-antique-soft text-2xl sm:text-3xl">山・聖地管理</h1>
          </div>
          <button
            type="button"
            onClick={() =>
              setEditor(tab === 'mountains' ? { type: 'mountain' } : { type: 'sacred-place' })
            }
            className="bg-secondary text-txt-sub min-h-11 w-full rounded-full px-5 py-2.5 font-medium sm:w-auto"
          >
            ＋ 新規登録
          </button>
        </div>
        <div
          className="bg-gray-light mt-6 grid grid-cols-2 rounded-2xl p-1"
          role="tablist"
          aria-label="管理対象"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'mountains'}
            onClick={() => {
              setTab('mountains');
              setFeedback(null);
            }}
            className={`rounded-xl px-4 py-2.5 ${tab === 'mountains' ? 'text-secondary bg-white shadow-sm' : 'text-iwa'}`}
          >
            山（{mountains.length}）
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'sacred-places'}
            onClick={() => {
              setTab('sacred-places');
              setFeedback(null);
            }}
            className={`rounded-xl px-4 py-2.5 ${tab === 'sacred-places' ? 'text-secondary bg-white shadow-sm' : 'text-iwa'}`}
          >
            聖地（{places.length}）
          </button>
        </div>
        <form onSubmit={search} className="mt-5 flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="admin-place-search">
            名前・都道府県で検索
          </label>
          <input
            id="admin-place-search"
            className="border-gray-scale focus:border-secondary min-w-0 flex-1 rounded-full border px-4 py-2.5 outline-none"
            type="search"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="名前・都道府県で検索"
          />
          <button
            type="submit"
            className="bg-primary text-txt-main min-h-11 rounded-full px-5 py-2.5"
          >
            検索
          </button>
        </form>
        {feedback && (
          <div className="mt-5">
            <FeedbackMessage tone={feedback.tone}>{feedback.message}</FeedbackMessage>
          </div>
        )}
        <div className="mt-6" aria-live="polite">
          {loading ? (
            <p role="status" className="text-iwa py-10 text-center">
              読み込み中…
            </p>
          ) : items.length === 0 ? (
            <p className="bg-gray-light text-iwa rounded-2xl py-10 text-center">
              該当するデータはありません。
            </p>
          ) : (
            <ul className="space-y-3">
              {tab === 'mountains'
                ? mountains.map((mountain) => (
                    <li key={mountain.id} className="border-gray-scale rounded-2xl border p-4">
                      <div className="flex flex-wrap justify-between gap-3">
                        <div>
                          <h2 className="font-medium">{mountain.name}</h2>
                          <p className="text-iwa text-sm">
                            {mountain.prefecture} ・ 関連聖地 {mountain.sacredPlaceCount}件
                          </p>
                          <p className="text-iwa mt-1 text-xs">
                            更新: {formatUpdatedAt(mountain.updatedAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Link
                            href="/"
                            target="_blank"
                            className="text-secondary text-sm underline underline-offset-4"
                          >
                            公開画面
                          </Link>
                          <button
                            type="button"
                            onClick={() => setEditor({ type: 'mountain', item: mountain })}
                            className="border-secondary text-secondary rounded-full border px-4 py-2 text-sm"
                          >
                            編集
                          </button>
                        </div>
                      </div>
                    </li>
                  ))
                : places.map((place) => (
                    <li key={place.id} className="border-gray-scale rounded-2xl border p-4">
                      <div className="flex flex-wrap justify-between gap-3">
                        <div>
                          <h2 className="font-medium">{place.name}</h2>
                          <p className="text-iwa text-sm">
                            {place.prefecture} ・ {place.mountain?.name ?? '関連する山なし'}
                          </p>
                          <p className="text-iwa mt-1 text-xs">
                            更新: {formatUpdatedAt(place.updatedAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Link
                            href={`/sacred-places/${place.id}`}
                            target="_blank"
                            className="text-secondary text-sm underline underline-offset-4"
                          >
                            詳細をプレビュー
                          </Link>
                          <button
                            type="button"
                            onClick={() => setEditor({ type: 'sacred-place', item: place })}
                            className="border-secondary text-secondary rounded-full border px-4 py-2 text-sm"
                          >
                            編集
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
