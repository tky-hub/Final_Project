'use client';

import { SaveConfirmDialog } from '@/features/admin-places/SaveConfirmDialog';
import { inputClass, labelClass } from '@/features/admin-places/formStyles';
import type {
  AdminCategory,
  AdminMountain,
  AdminSacredPlace,
  SacredPlaceInput,
} from '@/types/admin-place';
import { FormEvent, useMemo, useState } from 'react';

const today = () => new Date().toISOString().slice(0, 10);
const dateValue = (value?: string | null) => value?.slice(0, 10) ?? today();
const isoDate = (value: string) => new Date(`${value}T00:00:00.000Z`).toISOString();

type FormState = {
  name: string;
  nameKana: string;
  aliases: string;
  prefecture: string;
  categoryId: string;
  mountainId: string;
  description: string;
  annictWorkId: string;
  latitude: string;
  longitude: string;
  thumbnailUrl: string;
  sourceUrl: string;
  verifiedAt: string;
  isPublished: boolean;
};

function initialState(place?: AdminSacredPlace): FormState {
  return {
    name: place?.name ?? '',
    nameKana: place?.nameKana ?? '',
    aliases: place?.aliases.join('、') ?? '',
    prefecture: place?.prefecture ?? '',
    categoryId: place?.categoryId ?? '',
    mountainId: place?.mountainId ?? '',
    description: place?.description ?? '',
    annictWorkId: place?.annictWorkId ?? '',
    latitude: place ? String(place.latitude) : '',
    longitude: place ? String(place.longitude) : '',
    thumbnailUrl: place?.thumbnailUrl ?? '',
    sourceUrl: place?.sourceUrl ?? '',
    verifiedAt: dateValue(place?.verifiedAt),
    isPublished: place?.isPublished ?? true,
  };
}

type SacredPlaceFormProps = {
  place?: AdminSacredPlace;
  categories: AdminCategory[];
  mountains: AdminMountain[];
  saving: boolean;
  onCancel: () => void;
  onSave: (input: SacredPlaceInput) => Promise<void>;
};

export function SacredPlaceForm({
  place,
  categories,
  mountains,
  saving,
  onCancel,
  onSave,
}: SacredPlaceFormProps) {
  const [form, setForm] = useState(() => initialState(place));
  const [pendingInput, setPendingInput] = useState<SacredPlaceInput | null>(null);
  const modeLabel = place ? '聖地を編集' : '聖地を新規登録';
  const input = useMemo<SacredPlaceInput>(
    () => ({
      name: form.name.trim(),
      nameKana: form.nameKana.trim() || null,
      aliases: form.aliases
        .split(/[、,]/)
        .map((alias) => alias.trim())
        .filter(Boolean),
      prefecture: form.prefecture.trim(),
      categoryId: form.categoryId,
      mountainId: form.mountainId || null,
      description: form.description.trim() || null,
      annictWorkId: form.annictWorkId.trim() || null,
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      thumbnailUrl: form.thumbnailUrl.trim() || null,
      sourceUrl: form.sourceUrl.trim() || null,
      verifiedAt: isoDate(form.verifiedAt),
      isPublished: form.isPublished,
    }),
    [form],
  );
  const update = (key: keyof FormState, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  const requestSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPendingInput(input);
  };
  const categoryName = categories.find((category) => category.id === input.categoryId)?.name ?? '';
  const mountainName =
    mountains.find((mountain) => mountain.id === input.mountainId)?.name ?? '関連する山なし';

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm md:p-7">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h2 className="font-zen-antique-soft text-2xl">{modeLabel}</h2>
        <button type="button" onClick={onCancel} className="text-iwa underline underline-offset-4">
          一覧へ戻る
        </button>
      </div>
      <form className="space-y-6" onSubmit={requestSave}>
        <div className="grid gap-4 md:grid-cols-2">
          <label className={labelClass}>
            聖地名<span className="text-momiji">必須</span>
            <input
              className={inputClass}
              required
              maxLength={150}
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
            />
          </label>
          <label className={labelClass}>
            読み仮名
            <input
              className={inputClass}
              maxLength={150}
              value={form.nameKana}
              onChange={(e) => update('nameKana', e.target.value)}
            />
          </label>
          <label className={labelClass}>
            別名（読点区切り）
            <input
              className={inputClass}
              maxLength={500}
              value={form.aliases}
              onChange={(e) => update('aliases', e.target.value)}
            />
          </label>
          <label className={labelClass}>
            都道府県<span className="text-momiji">必須</span>
            <input
              className={inputClass}
              required
              maxLength={20}
              value={form.prefecture}
              onChange={(e) => update('prefecture', e.target.value)}
            />
          </label>
          <label className={labelClass}>
            カテゴリ<span className="text-momiji">必須</span>
            <select
              className={inputClass}
              required
              value={form.categoryId}
              onChange={(e) => update('categoryId', e.target.value)}
            >
              <option value="">選択してください</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            関連する山
            <select
              className={inputClass}
              value={form.mountainId}
              onChange={(e) => update('mountainId', e.target.value)}
            >
              <option value="">山を関連付けない</option>
              {mountains.map((mountain) => (
                <option key={mountain.id} value={mountain.id}>
                  {mountain.name}（{mountain.prefecture}）
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            緯度<span className="text-momiji">必須</span>
            <input
              className={inputClass}
              type="number"
              required
              min={-90}
              max={90}
              step="0.000001"
              value={form.latitude}
              onChange={(e) => update('latitude', e.target.value)}
            />
          </label>
          <label className={labelClass}>
            経度<span className="text-momiji">必須</span>
            <input
              className={inputClass}
              type="number"
              required
              min={-180}
              max={180}
              step="0.000001"
              value={form.longitude}
              onChange={(e) => update('longitude', e.target.value)}
            />
          </label>
          <label className={`${labelClass} md:col-span-2`}>
            座標・名称の出典URL<span className="text-momiji">必須</span>
            <input
              className={inputClass}
              type="url"
              required
              maxLength={2048}
              placeholder="https://example.com/source"
              value={form.sourceUrl}
              onChange={(e) => update('sourceUrl', e.target.value)}
            />
          </label>
          <label className={labelClass}>
            情報確認日<span className="text-momiji">必須</span>
            <input
              className={inputClass}
              type="date"
              required
              max={today()}
              value={form.verifiedAt}
              onChange={(e) => update('verifiedAt', e.target.value)}
            />
          </label>
          <label className={`${labelClass} flex-row items-center self-end pb-3`}>
            <input
              type="checkbox"
              checked={form.isPublished}
              onChange={(e) =>
                setForm((current) => ({ ...current, isPublished: e.target.checked }))
              }
            />
            候補として公開する
          </label>
          <label className={`${labelClass} md:col-span-2`}>
            紹介文
            <textarea
              className={`${inputClass} min-h-32 resize-y`}
              maxLength={10000}
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
            />
          </label>
          <label className={`${labelClass} md:col-span-2`}>
            代表写真URL
            <input
              className={inputClass}
              type="url"
              maxLength={2048}
              placeholder="https://example.com/photo.jpg"
              value={form.thumbnailUrl}
              onChange={(e) => update('thumbnailUrl', e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Annict作品ID
            <input
              className={inputClass}
              maxLength={100}
              value={form.annictWorkId}
              onChange={(e) => update('annictWorkId', e.target.value)}
            />
          </label>
        </div>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="border-gray-scale rounded-full border px-5 py-2.5"
          >
            キャンセル
          </button>
          <button
            type="submit"
            className="bg-secondary text-txt-sub rounded-full px-6 py-2.5 font-medium"
          >
            入力内容を確認
          </button>
        </div>
      </form>
      <SaveConfirmDialog
        open={Boolean(pendingInput)}
        title={`${modeLabel}の確認`}
        saving={saving}
        onCancel={() => setPendingInput(null)}
        onConfirm={() =>
          pendingInput && void onSave(pendingInput).finally(() => setPendingInput(null))
        }
        summary={[
          { label: '聖地名', value: input.name },
          { label: '都道府県', value: input.prefecture },
          { label: 'カテゴリ', value: categoryName },
          { label: '関連する山', value: mountainName },
          { label: '座標', value: `${input.latitude}, ${input.longitude}` },
          { label: '出典', value: input.sourceUrl ?? '' },
          { label: '公開状態', value: input.isPublished ? '公開' : '非公開' },
        ]}
      />
    </section>
  );
}
