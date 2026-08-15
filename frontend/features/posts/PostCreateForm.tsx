'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  createPlaceRegistrationRequest,
  createPost,
  fetchPlaceCandidates,
  fetchRegisteredSite,
  PlaceCandidate,
  PostApiError,
  uploadPostPhoto,
} from '@/lib/api/posts';
import { PREFECTURES } from './prefectures';

const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

type FieldErrors = Partial<Record<'prefecture' | 'keyword' | 'photo' | 'consent', string>>;

export function PostCreateForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialSiteId = searchParams.get('siteId');
  const previewUrlRef = useRef('');
  const [prefecture, setPrefecture] = useState('');
  const [keyword, setKeyword] = useState('');
  const [candidates, setCandidates] = useState<PlaceCandidate[]>([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [caption, setCaption] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState('');
  const [exifConsent, setExifConsent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [submitPhase, setSubmitPhase] = useState<'idle' | 'uploading' | 'saving'>('idle');
  const [showRequest, setShowRequest] = useState(false);
  const [requestType, setRequestType] = useState<'mountain' | 'sacred_site'>('sacred_site');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [requestNote, setRequestNote] = useState('');
  const [requesting, setRequesting] = useState(false);
  const [completed, setCompleted] = useState<{
    postId: string;
    siteId: string | null;
    mountainId: string | null;
  } | null>(null);

  useEffect(() => {
    if (!initialSiteId) return;
    let active = true;
    fetchRegisteredSite(initialSiteId)
      .then((site) => {
        if (!active || !site) return;
        const candidate: PlaceCandidate = {
          type: 'sacred_site',
          id: site.id,
          name: site.name,
          nameKana: null,
          prefecture: site.prefecture,
          lat: site.lat,
          lng: site.lng,
          sourceUrl: null,
          verifiedAt: null,
          mountain: null,
        };
        setPrefecture(site.prefecture);
        setKeyword(site.name);
        setCandidates([candidate]);
        setSelectedKey(`sacred_site:${site.id}`);
      })
      .catch(() => active && setMessage('指定された聖地を読み込めませんでした。'));
    return () => {
      active = false;
    };
  }, [initialSiteId]);

  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    },
    [],
  );

  const selected = useMemo(
    () => candidates.find((item) => `${item.type}:${item.id}` === selectedKey) ?? null,
    [candidates, selectedKey],
  );

  function invalidateSelection() {
    setCandidates([]);
    setSelectedKey('');
    setShowRequest(false);
    setMessage('');
  }

  async function handleSearch() {
    const errors: FieldErrors = {};
    if (!prefecture) errors.prefecture = '都道府県を選択してください。';
    if (!keyword.trim()) errors.keyword = '山名・聖地名を入力してください。';
    setFieldErrors(errors);
    if (Object.keys(errors).length || isSearching) return;

    setIsSearching(true);
    setMessage('');
    setShowRequest(false);
    try {
      const result = await fetchPlaceCandidates(prefecture, keyword);
      setCandidates(result);
      setSelectedKey(result.length === 1 ? `${result[0].type}:${result[0].id}` : '');
      if (result.length === 0) {
        setMessage('登録済みの山・聖地が見つかりませんでした。未登録場所として申請できます。');
        setShowRequest(true);
      }
    } catch (error) {
      if (error instanceof PostApiError && error.status === 401) {
        router.replace('/sign-in?next=/posts/new');
        return;
      }
      setMessage('登録済みの山・聖地を取得できませんでした。時間をおいて再試行してください。');
    } finally {
      setIsSearching(false);
    }
  }

  async function handleRequest() {
    if (!prefecture || !keyword.trim() || requesting) return;
    setRequesting(true);
    try {
      await createPlaceRegistrationRequest({
        placeType: requestType,
        name: keyword.trim(),
        prefecture,
        referenceUrl: referenceUrl.trim() || undefined,
        note: requestNote.trim() || undefined,
      });
      setMessage('未登録場所を申請しました。管理者の確認・登録後に選択して投稿できます。');
      setShowRequest(false);
    } catch (error) {
      setMessage(error instanceof PostApiError ? error.message : '申請を送信できませんでした。');
    } finally {
      setRequesting(false);
    }
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    setPreviewUrl('');
    setUploadedPhotoUrl('');
    if (!file) return setPhoto(null);
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type) || file.size > MAX_FILE_SIZE) {
      setPhoto(null);
      setFieldErrors((current) => ({
        ...current,
        photo: 'JPEG・PNG・WebPの5MB以下を選択してください。',
      }));
      return;
    }
    setPhoto(file);
    const url = URL.createObjectURL(file);
    previewUrlRef.current = url;
    setPreviewUrl(url);
    setFieldErrors((current) => ({ ...current, photo: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors: FieldErrors = {};
    if (!selected) errors.keyword = '投稿先を選択してください。';
    if (!photo) errors.photo = '写真を選択してください。';
    if (!exifConsent) errors.consent = 'EXIF除去への同意が必要です。';
    setFieldErrors(errors);
    if (Object.keys(errors).length || !selected || !photo || submitPhase !== 'idle') return;

    try {
      let photoUrl = uploadedPhotoUrl;
      if (!photoUrl) {
        setSubmitPhase('uploading');
        photoUrl = await uploadPostPhoto(photo);
        setUploadedPhotoUrl(photoUrl);
      }
      setSubmitPhase('saving');
      setCompleted(
        await createPost({
          ...(selected.type === 'mountain' ? { mountainId: selected.id } : { siteId: selected.id }),
          photoUrl,
          caption: caption.trim() || undefined,
        }),
      );
    } catch (error) {
      if (error instanceof PostApiError && error.status === 401) {
        router.replace('/sign-in?next=/posts/new');
        return;
      }
      setMessage('投稿を保存できませんでした。時間をおいて再試行してください。');
    } finally {
      setSubmitPhase('idle');
    }
  }

  if (completed) {
    return (
      <main className="mx-auto px-4 py-8">
        <section className="border-primary bg-gray-light rounded-3xl border p-6 text-center shadow-sm">
          <p className="text-secondary text-sm font-bold">投稿完了</p>
          <h1 className="mt-2 text-2xl font-bold">写真を投稿しました</h1>
          <div className="mt-6 grid gap-3">
            {completed.siteId && (
              <Link
                className="bg-secondary text-txt-sub rounded-full px-4 py-3 font-bold"
                href={`/sacred-places/${completed.siteId}`}
              >
                聖地詳細で確認する
              </Link>
            )}
            <Link
              className="border-secondary text-secondary rounded-full border px-4 py-3 font-bold"
              href="/"
            >
              地図で確認する
            </Link>
            <Link className="text-secondary px-4 py-2 font-bold underline" href="/mypage/memories">
              自分の記録へ
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto px-4 py-8">
      <section className="border-gray-scale bg-gray-light rounded-3xl border p-5 shadow-sm sm:p-7">
        <p className="text-secondary text-sm font-bold">山・聖地の記録</p>
        <h1 className="mt-2 text-2xl font-bold">写真を投稿する</h1>
        <p className="mt-2 text-sm leading-6">確認済みの山・聖地を選択して思い出を残します。</p>
        <form className="mt-7 space-y-6" onSubmit={handleSubmit} noValidate>
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">
              都道府県 <span className="text-momiji">必須</span>
            </span>
            <select
              value={prefecture}
              onChange={(event) => {
                setPrefecture(event.target.value);
                invalidateSelection();
              }}
              className="border-gray-scale bg-bg focus:border-secondary w-full rounded-xl border px-3 py-3 outline-none"
            >
              <option value="">選択してください</option>
              {PREFECTURES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            {fieldErrors.prefecture && (
              <p className="text-momiji mt-1 text-sm">{fieldErrors.prefecture}</p>
            )}
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">
              山名・聖地名 <span className="text-momiji">必須</span>
            </span>
            <input
              value={keyword}
              maxLength={150}
              onChange={(event) => {
                setKeyword(event.target.value);
                invalidateSelection();
              }}
              placeholder="例：高尾山、薬王院"
              className="border-gray-scale bg-bg focus:border-secondary w-full rounded-xl border px-3 py-3 outline-none"
            />
            {fieldErrors.keyword && (
              <p className="text-momiji mt-1 text-sm">{fieldErrors.keyword}</p>
            )}
          </label>
          <button
            type="button"
            onClick={handleSearch}
            disabled={isSearching}
            className="bg-accent text-txt-main w-full rounded-full px-4 py-3 font-bold disabled:opacity-60"
          >
            {isSearching ? '登録済みデータを検索しています…' : '登録済みの山・聖地を検索する'}
          </button>
          {candidates.length > 0 && (
            <fieldset className="space-y-3">
              <legend className="text-sm font-bold">
                投稿先 <span className="text-momiji">選択必須</span>
              </legend>
              {candidates.map((candidate) => {
                const key = `${candidate.type}:${candidate.id}`;
                return (
                  <label
                    key={key}
                    className="border-gray-scale bg-bg block cursor-pointer rounded-2xl border p-4"
                  >
                    <span className="flex gap-3">
                      <input
                        type="radio"
                        name="candidate"
                        checked={selectedKey === key}
                        onChange={() => setSelectedKey(key)}
                        className="mt-1 h-5 w-5 shrink-0"
                      />
                      <span className="min-w-0">
                        <span className="block font-bold">{candidate.name}</span>
                        <span className="mt-1 block text-sm">
                          {candidate.prefecture}・{candidate.type === 'mountain' ? '山' : '聖地'}
                        </span>
                        {candidate.mountain && (
                          <span className="text-iwa mt-1 block text-xs">
                            関連する山：{candidate.mountain.name}
                          </span>
                        )}
                        <span className="text-iwa mt-1 block text-xs">
                          緯度 {candidate.lat.toFixed(5)} / 経度 {candidate.lng.toFixed(5)}
                        </span>
                      </span>
                    </span>
                  </label>
                );
              })}
            </fieldset>
          )}
          {message && (
            <div role="alert" className="border-primary bg-bg rounded-2xl border p-4 text-sm">
              {message}{' '}
              <Link className="text-secondary font-bold underline" href="/mypage/place-requests">
                申請状況を見る
              </Link>
            </div>
          )}
          {showRequest && (
            <fieldset className="border-gray-scale bg-bg space-y-4 rounded-2xl border p-4">
              <legend className="px-1 font-bold">未登録場所を申請</legend>
              <label className="block text-sm font-bold">
                種別
                <select
                  value={requestType}
                  onChange={(e) => setRequestType(e.target.value as 'mountain' | 'sacred_site')}
                  className="border-gray-scale mt-1 w-full rounded-xl border p-3"
                >
                  <option value="sacred_site">聖地</option>
                  <option value="mountain">山</option>
                </select>
              </label>
              <label className="block text-sm font-bold">
                参考URL
                <input
                  type="url"
                  value={referenceUrl}
                  onChange={(e) => setReferenceUrl(e.target.value)}
                  className="border-gray-scale mt-1 w-full rounded-xl border p-3"
                  placeholder="https://..."
                />
              </label>
              <label className="block text-sm font-bold">
                補足
                <textarea
                  value={requestNote}
                  onChange={(e) => setRequestNote(e.target.value)}
                  maxLength={1000}
                  className="border-gray-scale mt-1 w-full rounded-xl border p-3"
                />
              </label>
              <button
                type="button"
                onClick={handleRequest}
                disabled={requesting}
                className="bg-secondary text-txt-sub w-full rounded-full px-4 py-3 font-bold"
              >
                {requesting ? '申請中…' : 'この場所を申請する'}
              </button>
            </fieldset>
          )}
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">
              写真 <span className="text-momiji">必須・1枚</span>
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoChange}
              className="border-gray-scale bg-bg w-full rounded-xl border p-2 text-xs file:mr-2 file:max-w-full sm:p-3 sm:text-sm"
            />
            <p className="text-iwa mt-1 text-xs">
              JPEG・PNG・WebP、5MB以下。サーバーでJPEG化しEXIFを除去します。
            </p>
            {fieldErrors.photo && <p className="text-momiji mt-1 text-sm">{fieldErrors.photo}</p>}
            {previewUrl && (
              <div
                role="img"
                aria-label="選択した写真のプレビュー"
                className="mt-3 aspect-video rounded-2xl bg-cover bg-center"
                style={{ backgroundImage: `url(${previewUrl})` }}
              />
            )}
          </label>
          <label className="flex gap-3 text-sm leading-6">
            <input
              type="checkbox"
              checked={exifConsent}
              onChange={(event) => setExifConsent(event.target.checked)}
              className="mt-1 h-5 w-5 shrink-0"
            />
            プライバシー保護のため、写真のEXIF（撮影日時・位置情報など）を削除することに同意します。
          </label>
          {fieldErrors.consent && <p className="text-momiji text-sm">{fieldErrors.consent}</p>}
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">
              コメント <span className="text-iwa font-normal">任意</span>
            </span>
            <textarea
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              maxLength={2000}
              rows={5}
              className="border-gray-scale bg-bg w-full rounded-xl border px-3 py-3"
            />
          </label>
          <button
            type="submit"
            disabled={submitPhase !== 'idle' || !selected}
            className="bg-secondary text-txt-sub w-full rounded-full px-4 py-3 font-bold disabled:opacity-50"
          >
            {submitPhase === 'uploading'
              ? '写真を安全に処理しています…'
              : submitPhase === 'saving'
                ? '投稿を保存しています…'
                : 'この内容で投稿する'}
          </button>
        </form>
      </section>
    </main>
  );
}
