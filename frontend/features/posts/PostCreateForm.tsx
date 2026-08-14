'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  createPost,
  fetchRegisteredSite,
  fetchRegisteredSites,
  LocationCandidate,
  PostApiError,
  RegisteredSite,
  resolvePostLocation,
  uploadPostPhoto,
} from '@/lib/api/posts';
import { PREFECTURES } from './prefectures';

type CandidateChoice = {
  key: string;
  candidate: LocationCandidate;
  site: RegisteredSite | null;
};

type FieldErrors = Partial<Record<'prefecture' | 'placeName' | 'photo' | 'consent', string>>;

const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

function normalized(value: string) {
  return value
    .normalize('NFKC')
    .replace(/[\s・･]/g, '')
    .toLocaleLowerCase('ja');
}

export function matchCandidateToSite(
  candidate: LocationCandidate,
  sites: RegisteredSite[],
  prefecture: string,
): RegisteredSite | null {
  const eligible = sites.filter((site) => site.prefecture === prefecture);
  const exact = eligible.filter(
    (site) => normalized(site.name) === normalized(candidate.normalizedName),
  );
  const pool = exact.length > 0 ? exact : eligible;
  const nearest = pool
    .map((site) => ({
      site,
      distance: (site.lat - candidate.lat) ** 2 + (site.lng - candidate.lng) ** 2,
    }))
    .sort((a, b) => a.distance - b.distance)[0];

  if (!nearest) return null;
  return exact.length > 0 || nearest.distance <= 0.000025 ? nearest.site : null;
}

export function PostCreateForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialSiteId = searchParams.get('siteId');
  const placeNameRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const previewUrlRef = useRef('');
  const [prefecture, setPrefecture] = useState('');
  const [placeName, setPlaceName] = useState('');
  const [caption, setCaption] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState('');
  const [locationConsent, setLocationConsent] = useState(false);
  const [exifConsent, setExifConsent] = useState(false);
  const [choices, setChoices] = useState<CandidateChoice[]>([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [initialSite, setInitialSite] = useState<RegisteredSite | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState('');
  const [errorStage, setErrorStage] = useState<'location' | 'submission' | null>(null);
  const [isResolving, setIsResolving] = useState(false);
  const [submitPhase, setSubmitPhase] = useState<'idle' | 'uploading' | 'saving'>('idle');
  const [completed, setCompleted] = useState<{ postId: string; siteId: string } | null>(null);

  useEffect(() => {
    if (!initialSiteId) return;
    let active = true;
    fetchRegisteredSite(initialSiteId)
      .then((site) => {
        if (!active || !site) return;
        setInitialSite(site);
        setPrefecture(site.prefecture);
        setPlaceName(site.name);
      })
      .catch(() => {
        if (active) setMessage('指定された聖地を読み込めませんでした。手動で入力してください。');
      });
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

  const selectedChoice = useMemo(
    () => choices.find((choice) => choice.key === selectedKey) ?? null,
    [choices, selectedKey],
  );

  function invalidateLocation() {
    setChoices([]);
    setSelectedKey('');
    setMessage('');
    setErrorStage(null);
  }

  function validateLocation() {
    const errors: FieldErrors = {};
    if (!prefecture) errors.prefecture = '都道府県を選択してください。';
    if (!placeName.trim()) errors.placeName = '聖地名を入力してください。';
    if (!locationConsent) errors.consent = '位置情報の解析への同意が必要です。';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleResolve() {
    if (!validateLocation() || isResolving) return;
    setIsResolving(true);
    setMessage('');
    setErrorStage(null);
    setChoices([]);
    setSelectedKey('');

    try {
      const [resolved, sites] = await Promise.all([
        resolvePostLocation(prefecture, placeName.trim()),
        fetchRegisteredSites(placeName.trim()),
      ]);
      const availableSites = initialSite ? [...sites, initialSite] : sites;
      const nextChoices = resolved.candidates.map((candidate, index) => ({
        key: `${candidate.lat}:${candidate.lng}:${index}`,
        candidate,
        site: matchCandidateToSite(candidate, availableSites, prefecture),
      }));
      setChoices(nextChoices);

      if (nextChoices.length === 0) {
        setMessage('候補が見つかりませんでした。聖地名を修正して再度お試しください。');
        setErrorStage('location');
      } else if (nextChoices.length === 1) {
        setSelectedKey(nextChoices[0].key);
      }
    } catch (error) {
      if (error instanceof PostApiError && error.status === 401) {
        router.replace('/sign-in?next=/posts/new');
        return;
      }
      setMessage(
        '位置候補を取得できませんでした。AIまたは地図サービスが一時的に利用できない可能性があります。',
      );
      setErrorStage('location');
    } finally {
      setIsResolving(false);
    }
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = '';
    setPreviewUrl('');
    setUploadedPhotoUrl('');
    setFieldErrors((current) => ({ ...current, photo: undefined }));
    if (!file) {
      setPhoto(null);
      return;
    }
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setPhoto(null);
      setFieldErrors((current) => ({ ...current, photo: 'JPEG、PNG、WebPを選択してください。' }));
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setPhoto(null);
      setFieldErrors((current) => ({ ...current, photo: '写真は5MB以下にしてください。' }));
      return;
    }
    setPhoto(file);
    const nextPreviewUrl = URL.createObjectURL(file);
    previewUrlRef.current = nextPreviewUrl;
    setPreviewUrl(nextPreviewUrl);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitPhase !== 'idle') return;

    const errors: FieldErrors = {};
    if (!photo) errors.photo = '写真を選択してください。';
    if (!selectedChoice) errors.placeName = '投稿する位置候補を選択してください。';
    if (!locationConsent || !exifConsent) errors.consent = '2つの同意項目を確認してください。';
    setFieldErrors(errors);
    setMessage('');
    setErrorStage(null);
    if (Object.keys(errors).length > 0 || !photo || !selectedChoice) return;

    let didUpload = Boolean(uploadedPhotoUrl);
    try {
      let photoUrl = uploadedPhotoUrl;
      if (!photoUrl) {
        setSubmitPhase('uploading');
        photoUrl = await uploadPostPhoto(photo);
        setUploadedPhotoUrl(photoUrl);
        didUpload = true;
      }
      setSubmitPhase('saving');
      const result = await createPost({
        ...(selectedChoice.site
          ? { siteId: selectedChoice.site.id }
          : {
              location: {
                prefecture,
                normalizedName: selectedChoice.candidate.normalizedName,
                formattedAddress: selectedChoice.candidate.formattedAddress,
                lat: selectedChoice.candidate.lat,
                lng: selectedChoice.candidate.lng,
              },
            }),
        photoUrl,
        caption: caption.trim() || undefined,
      });
      setCompleted(result);
    } catch (error) {
      if (error instanceof PostApiError && error.status === 401) {
        router.replace('/sign-in?next=/posts/new');
        return;
      }
      setMessage(
        didUpload
          ? '投稿を保存できませんでした。写真はアップロード済みです。再試行してください。'
          : '写真を保存できませんでした。時間をおいて再試行してください。',
      );
      setErrorStage('submission');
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
          <p className="mt-3 text-sm leading-6">
            地図・聖地詳細・登山／聖地巡礼の記録に追加されました。
          </p>
          <div className="mt-6 grid gap-3">
            <Link
              className="bg-secondary text-txt-sub rounded-full px-4 py-3 font-bold"
              href={`/sacred-places/${completed.siteId}`}
            >
              聖地詳細で確認する
            </Link>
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
        <p className="text-secondary text-sm font-bold">聖地の記録</p>
        <h1 className="mt-2 text-2xl font-bold">写真を投稿する</h1>
        <p className="mt-2 text-sm leading-6">
          地名から位置候補を確認して、訪れた思い出を残します。
        </p>

        <form ref={formRef} className="mt-7 space-y-6" onSubmit={handleSubmit} noValidate>
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">
              都道府県 <span className="text-momiji">必須</span>
            </span>
            <select
              value={prefecture}
              onChange={(event) => {
                setPrefecture(event.target.value);
                invalidateLocation();
              }}
              className="border-gray-scale bg-bg focus:border-secondary w-full rounded-xl border px-3 py-3 outline-none"
            >
              <option value="">選択してください</option>
              {PREFECTURES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {fieldErrors.prefecture && (
              <p className="text-momiji mt-1 text-sm">{fieldErrors.prefecture}</p>
            )}
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">
              聖地名 <span className="text-momiji">必須</span>
            </span>
            <input
              ref={placeNameRef}
              value={placeName}
              maxLength={100}
              onChange={(event) => {
                setPlaceName(event.target.value);
                invalidateLocation();
              }}
              placeholder="例：高尾山 薬王院"
              className="border-gray-scale bg-bg focus:border-secondary w-full rounded-xl border px-3 py-3 outline-none"
            />
            {fieldErrors.placeName && (
              <p className="text-momiji mt-1 text-sm">{fieldErrors.placeName}</p>
            )}
          </label>

          <fieldset className="border-gray-scale bg-bg space-y-3 rounded-2xl border p-4">
            <legend className="px-1 text-sm font-bold">位置情報と写真の取り扱い</legend>
            <label className="flex gap-3 text-sm leading-6">
              <input
                type="checkbox"
                checked={locationConsent}
                onChange={(event) => setLocationConsent(event.target.checked)}
                className="mt-1 h-5 w-5 shrink-0"
              />
              入力した都道府県・聖地名を、AIによる表記の正規化とGoogle
              Mapsの座標検索に利用することに同意します。
            </label>
            <label className="flex gap-3 text-sm leading-6">
              <input
                type="checkbox"
                checked={exifConsent}
                onChange={(event) => setExifConsent(event.target.checked)}
                className="mt-1 h-5 w-5 shrink-0"
              />
              プライバシー保護のため、アップロード時に写真のEXIF（撮影日時・位置情報など）を削除することに同意します。
            </label>
            {fieldErrors.consent && <p className="text-momiji text-sm">{fieldErrors.consent}</p>}
          </fieldset>

          <button
            type="button"
            onClick={handleResolve}
            disabled={isResolving}
            className="bg-accent text-txt-main w-full rounded-full px-4 py-3 font-bold disabled:opacity-60"
          >
            {isResolving ? '位置候補を確認しています…' : '位置候補を確認する'}
          </button>

          {choices.length > 0 && (
            <fieldset className="space-y-3">
              <legend className="text-sm font-bold">
                位置候補 <span className="text-momiji">選択必須</span>
              </legend>
              {choices.map((choice) => (
                <label
                  key={choice.key}
                  className="border-gray-scale bg-bg block cursor-pointer rounded-2xl border p-4"
                >
                  <span className="flex gap-3">
                    <input
                      type="radio"
                      name="candidate"
                      value={choice.key}
                      checked={selectedKey === choice.key}
                      onChange={() => setSelectedKey(choice.key)}
                      className="mt-1 h-5 w-5 shrink-0"
                    />
                    <span>
                      <span className="block font-bold">{choice.candidate.normalizedName}</span>
                      <span className="mt-1 block text-sm">
                        {choice.candidate.formattedAddress}
                      </span>
                      <span className="text-iwa mt-1 block text-xs">
                        緯度 {choice.candidate.lat.toFixed(5)} / 経度{' '}
                        {choice.candidate.lng.toFixed(5)}
                      </span>
                      <span className="text-secondary mt-2 block text-xs font-bold">
                        {choice.site
                          ? `登録済み聖地「${choice.site.name}」に紐付けます`
                          : '近接する登録済み聖地がなければ、新しい聖地として登録します。'}
                      </span>
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>
          )}

          {message && (
            <div role="alert" className="border-momiji bg-bg rounded-2xl border p-4 text-sm">
              <p>{message}</p>
              {errorStage && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {errorStage === 'location' ? (
                    <>
                      <button
                        type="button"
                        onClick={handleResolve}
                        className="text-secondary font-bold underline"
                      >
                        再試行
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          invalidateLocation();
                          placeNameRef.current?.focus();
                        }}
                        className="text-secondary font-bold underline"
                      >
                        地名を手動修正
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => formRef.current?.requestSubmit()}
                      className="text-secondary font-bold underline"
                    >
                      投稿を再試行
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      router.push(initialSiteId ? `/sacred-places/${initialSiteId}` : '/')
                    }
                    className="text-iwa font-bold underline"
                  >
                    キャンセル
                  </button>
                </div>
              )}
            </div>
          )}

          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">
              写真 <span className="text-momiji">必須・1枚</span>
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoChange}
              className="border-gray-scale bg-bg w-full rounded-xl border p-3 text-sm"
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

          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">
              コメント <span className="text-iwa font-normal">任意</span>
            </span>
            <textarea
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              maxLength={2000}
              rows={5}
              placeholder="訪れたときの思い出や感想"
              className="border-gray-scale bg-bg focus:border-secondary w-full resize-y rounded-xl border px-3 py-3 outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={submitPhase !== 'idle' || !selectedChoice}
            className="bg-secondary text-txt-sub w-full rounded-full px-4 py-3 font-bold disabled:cursor-not-allowed disabled:opacity-50"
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
