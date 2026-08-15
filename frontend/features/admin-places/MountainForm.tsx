'use client';

import { SaveConfirmDialog } from '@/features/admin-places/SaveConfirmDialog';
import { fieldsetClass, inputClass, labelClass } from '@/features/admin-places/formStyles';
import type {
  AdminMountain,
  MountainFeatureTag,
  MountainInput,
  MountainTagCode,
  PublicTransportAccess,
} from '@/types/admin-place';
import { FormEvent, useMemo, useState } from 'react';

const today = () => new Date().toISOString().slice(0, 10);
const dateValue = (value?: string) => value?.slice(0, 10) ?? today();
const isoDate = (value: string) => new Date(`${value}T00:00:00.000Z`).toISOString();
type TagForm = { enabled: boolean; sourceUrl: string; verifiedAt: string };
type FormState = {
  name: string;
  nameKana: string;
  aliases: string;
  isPublished: boolean;
  prefecture: string;
  elevation: string;
  difficulty: string;
  recommendedSeason: string;
  latitude: string;
  longitude: string;
  roundTripMinutes: string;
  dayTripSuitable: 'true' | 'false';
  publicTransportAccess: PublicTransportAccess;
  publicTransportNotes: string;
  sourceUrl: string;
  verifiedAt: string;
  tags: Record<MountainTagCode, TagForm>;
};

function tagState(tags: MountainFeatureTag[], code: MountainTagCode): TagForm {
  const tag = tags.find((item) => item.tagCode === code);
  return {
    enabled: Boolean(tag),
    sourceUrl: tag?.sourceUrl ?? '',
    verifiedAt: dateValue(tag?.verifiedAt),
  };
}

function initialState(mountain?: AdminMountain): FormState {
  return {
    name: mountain?.name ?? '',
    nameKana: mountain?.nameKana ?? '',
    aliases: mountain?.aliases.join('、') ?? '',
    isPublished: mountain?.isPublished ?? true,
    prefecture: mountain?.prefecture ?? '',
    elevation: mountain ? String(mountain.elevation) : '',
    difficulty: mountain?.difficulty ?? '',
    recommendedSeason: mountain?.recommendedSeason ?? '',
    latitude: mountain ? String(mountain.latitude) : '',
    longitude: mountain ? String(mountain.longitude) : '',
    roundTripMinutes: mountain?.searchAttributes
      ? String(mountain.searchAttributes.roundTripMinutes)
      : '',
    dayTripSuitable: mountain?.searchAttributes?.dayTripSuitable === false ? 'false' : 'true',
    publicTransportAccess: mountain?.searchAttributes?.publicTransportAccess ?? 'good',
    publicTransportNotes: mountain?.searchAttributes?.publicTransportNotes ?? '',
    sourceUrl: mountain?.searchAttributes?.sourceUrl ?? '',
    verifiedAt: dateValue(mountain?.searchAttributes?.verifiedAt),
    tags: {
      autumn_leaves: tagState(mountain?.featureTags ?? [], 'autumn_leaves'),
      scenic_view: tagState(mountain?.featureTags ?? [], 'scenic_view'),
    },
  };
}

type MountainFormProps = {
  mountain?: AdminMountain;
  saving: boolean;
  onCancel: () => void;
  onSave: (input: MountainInput) => Promise<void>;
};

export function MountainForm({ mountain, saving, onCancel, onSave }: MountainFormProps) {
  const [form, setForm] = useState(() => initialState(mountain));
  const [pendingInput, setPendingInput] = useState<MountainInput | null>(null);
  const modeLabel = mountain ? '山を編集' : '山を新規登録';
  const input = useMemo<MountainInput>(
    () => ({
      name: form.name.trim(),
      nameKana: form.nameKana.trim(),
      aliases: form.aliases
        .split(/[、,]/)
        .map((alias) => alias.trim())
        .filter(Boolean),
      isPublished: form.isPublished,
      prefecture: form.prefecture.trim(),
      elevation: Number(form.elevation),
      difficulty: form.difficulty.trim() || null,
      recommendedSeason: form.recommendedSeason.trim() || null,
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      searchAttributes: {
        roundTripMinutes: Number(form.roundTripMinutes),
        dayTripSuitable: form.dayTripSuitable === 'true',
        publicTransportAccess: form.publicTransportAccess,
        publicTransportNotes: form.publicTransportNotes.trim() || null,
        sourceUrl: form.sourceUrl.trim(),
        verifiedAt: isoDate(form.verifiedAt),
      },
      featureTags: (['autumn_leaves', 'scenic_view'] as const)
        .filter((code) => form.tags[code].enabled)
        .map((tagCode) => ({
          tagCode,
          sourceUrl: form.tags[tagCode].sourceUrl.trim(),
          verifiedAt: isoDate(form.tags[tagCode].verifiedAt),
        })),
    }),
    [form],
  );
  const update = (key: keyof Omit<FormState, 'tags'>, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  const updateTag = (code: MountainTagCode, patch: Partial<TagForm>) =>
    setForm((current) => ({
      ...current,
      tags: { ...current.tags, [code]: { ...current.tags[code], ...patch } },
    }));
  const requestSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPendingInput(input);
  };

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
            山名<span className="text-momiji">必須</span>
            <input
              className={inputClass}
              required
              maxLength={100}
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
            />
          </label>
          <label className={labelClass}>
            山名かな<span className="text-momiji">必須</span>
            <input
              className={inputClass}
              required
              maxLength={100}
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
            標高（m）<span className="text-momiji">必須</span>
            <input
              className={inputClass}
              type="number"
              required
              min={0}
              max={10000}
              step={1}
              value={form.elevation}
              onChange={(e) => update('elevation', e.target.value)}
            />
          </label>
          <label className={labelClass}>
            難易度
            <input
              className={inputClass}
              maxLength={50}
              value={form.difficulty}
              onChange={(e) => update('difficulty', e.target.value)}
            />
          </label>
          <label className={labelClass}>
            おすすめ季節
            <input
              className={inputClass}
              maxLength={100}
              value={form.recommendedSeason}
              onChange={(e) => update('recommendedSeason', e.target.value)}
            />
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
        </div>
        <fieldset className={fieldsetClass}>
          <legend className="px-2 font-medium">AI推薦用の検索属性</legend>
          <p className="text-iwa mb-4 text-xs">
            推測値ではなく、根拠を確認した情報を入力してください。
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <label className={labelClass}>
              代表コース往復所要時間（分）<span className="text-momiji">必須</span>
              <input
                className={inputClass}
                type="number"
                required
                min={1}
                max={1440}
                step={1}
                value={form.roundTripMinutes}
                onChange={(e) => update('roundTripMinutes', e.target.value)}
              />
            </label>
            <label className={labelClass}>
              日帰り可否<span className="text-momiji">必須</span>
              <select
                className={inputClass}
                value={form.dayTripSuitable}
                onChange={(e) => update('dayTripSuitable', e.target.value)}
              >
                <option value="true">日帰り可</option>
                <option value="false">日帰り不可</option>
              </select>
            </label>
            <label className={labelClass}>
              公共交通アクセス<span className="text-momiji">必須</span>
              <select
                className={inputClass}
                value={form.publicTransportAccess}
                onChange={(e) =>
                  update('publicTransportAccess', e.target.value as PublicTransportAccess)
                }
              >
                <option value="good">行きやすい</option>
                <option value="limited">本数・期間等に制約</option>
                <option value="none">通常時の公共交通なし</option>
              </select>
            </label>
            <label className={labelClass}>
              公共交通メモ
              <input
                className={inputClass}
                maxLength={500}
                value={form.publicTransportNotes}
                onChange={(e) => update('publicTransportNotes', e.target.value)}
              />
            </label>
            <label className={`${labelClass} md:col-span-2`}>
              属性情報の根拠URL<span className="text-momiji">必須</span>
              <input
                className={inputClass}
                type="url"
                required
                maxLength={2048}
                placeholder="https://example.com"
                value={form.sourceUrl}
                onChange={(e) => update('sourceUrl', e.target.value)}
              />
            </label>
            <label className={labelClass}>
              属性情報の確認日<span className="text-momiji">必須</span>
              <input
                className={inputClass}
                type="date"
                required
                max={today()}
                value={form.verifiedAt}
                onChange={(e) => update('verifiedAt', e.target.value)}
              />
            </label>
          </div>
        </fieldset>
        <fieldset className={fieldsetClass}>
          <legend className="px-2 font-medium">特徴タグ</legend>
          {(
            [
              ['autumn_leaves', '紅葉'],
              ['scenic_view', '展望'],
            ] as const
          ).map(([code, label]) => (
            <div
              key={code}
              className="border-gray-scale mt-3 border-t pt-4 first:mt-0 first:border-0 first:pt-0"
            >
              <label className="flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={form.tags[code].enabled}
                  onChange={(e) => updateTag(code, { enabled: e.target.checked })}
                />
                {label}タグを付ける
              </label>
              {form.tags[code].enabled && (
                <div className="mt-3 grid gap-4 md:grid-cols-2">
                  <label className={`${labelClass} md:col-span-2`}>
                    {label}の根拠URL<span className="text-momiji">必須</span>
                    <input
                      className={inputClass}
                      type="url"
                      required
                      maxLength={2048}
                      value={form.tags[code].sourceUrl}
                      onChange={(e) => updateTag(code, { sourceUrl: e.target.value })}
                    />
                  </label>
                  <label className={labelClass}>
                    {label}の確認日<span className="text-momiji">必須</span>
                    <input
                      className={inputClass}
                      type="date"
                      required
                      max={today()}
                      value={form.tags[code].verifiedAt}
                      onChange={(e) => updateTag(code, { verifiedAt: e.target.value })}
                    />
                  </label>
                </div>
              )}
            </div>
          ))}
        </fieldset>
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
          { label: '山名', value: input.name },
          { label: '都道府県', value: input.prefecture },
          { label: '公開状態', value: input.isPublished ? '公開' : '非公開' },
          { label: '座標', value: `${input.latitude}, ${input.longitude}` },
          { label: '往復所要時間', value: `${input.searchAttributes.roundTripMinutes}分` },
          {
            label: '特徴タグ',
            value:
              input.featureTags
                .map((tag) => (tag.tagCode === 'autumn_leaves' ? '紅葉' : '展望'))
                .join('、') || 'なし',
          },
        ]}
      />
    </section>
  );
}
