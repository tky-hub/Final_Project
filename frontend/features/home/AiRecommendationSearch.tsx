'use client';

import { useHomeFilter } from '@/features/home/HomeFilterProvider';
import { fetchMountainRecommendations } from '@/lib/api/mountain-recommendations';
import type {
  MountainRecommendation,
  MountainRecommendationResponse,
  RecommendationConditions,
  RecommendationFallbackReason,
} from '@/types/mountain-recommendation';
import { Clock3, MapPin, Sparkles, TrainFront, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

const MAX_QUERY_LENGTH = 500;

const DIFFICULTY_LABELS: Record<string, string> = {
  beginner: '初心者向け',
  intermediate: '中級者向け',
  advanced: '上級者向け',
};

const SEASON_LABELS: Record<string, string> = {
  spring: '春',
  summer: '夏',
  autumn: '秋',
  winter: '冬',
};

const FEATURE_LABELS: Record<string, string> = {
  autumn_leaves: '紅葉',
  scenic_view: '展望',
};

const SACRED_SITE_TYPE_LABELS: Record<string, string> = {
  anime: 'アニメ',
  drama: 'ドラマ',
  shrine: '神社',
  temple: '寺院',
};

const PUBLIC_TRANSPORT_LABELS: Record<string, string> = {
  good: 'アクセス良好',
  limited: '便が限定的',
  none: '公共交通なし',
};

const FALLBACK_MESSAGES: Record<RecommendationFallbackReason, string> = {
  CONDITIONS_INSUFFICIENT:
    '推薦条件を読み取れませんでした。地域、所要時間、季節などを加えてみてください。',
  NO_MATCHES: '条件に合う登録済みの山が見つかりませんでした。',
  AI_SERVICE_UNAVAILABLE:
    '現在AI推薦を利用できません。時間をおいて試すか、通常検索をご利用ください。',
  AI_TIMEOUT: 'AI推薦の応答に時間がかかっています。時間をおいて再度お試しください。',
};

type ConditionChip = { id: string; label: string };

function conditionChips(conditions: RecommendationConditions | null): ConditionChip[] {
  if (!conditions) return [];

  const chips: ConditionChip[] = [];
  if (conditions.area) chips.push({ id: 'area', label: `地域：${conditions.area}` });
  if (conditions.difficulty)
    chips.push({
      id: 'difficulty',
      label: `難易度：${DIFFICULTY_LABELS[conditions.difficulty]}`,
    });
  if (conditions.season)
    chips.push({ id: 'season', label: `季節：${SEASON_LABELS[conditions.season]}` });
  if (conditions.minElevation !== null)
    chips.push({ id: 'minElevation', label: `標高${conditions.minElevation}m以上` });
  if (conditions.maxElevation !== null)
    chips.push({ id: 'maxElevation', label: `標高${conditions.maxElevation}m以下` });
  if (conditions.maxRoundTripMinutes !== null)
    chips.push({
      id: 'maxRoundTripMinutes',
      label: `往復${formatMinutes(conditions.maxRoundTripMinutes)}以内`,
    });
  if (conditions.dayTrip !== null)
    chips.push({ id: 'dayTrip', label: conditions.dayTrip ? '日帰り可' : '宿泊向け' });
  if (conditions.publicTransport === 'required')
    chips.push({ id: 'publicTransport', label: '公共交通でアクセス可' });
  conditions.features.forEach((feature) =>
    chips.push({ id: `feature-${feature}`, label: FEATURE_LABELS[feature] }),
  );
  conditions.sacredSiteTypes.forEach((type) =>
    chips.push({ id: `sacred-${type}`, label: `聖地：${SACRED_SITE_TYPE_LABELS[type]}` }),
  );
  if (conditions.workTitle) chips.push({ id: 'workTitle', label: `作品：${conditions.workTitle}` });
  if (conditions.hasSacredSites !== null)
    chips.push({
      id: 'hasSacredSites',
      label: conditions.hasSacredSites ? '関連聖地あり' : '関連聖地なし',
    });
  return chips;
}

function formatMinutes(minutes: number | null): string {
  if (minutes === null) return '未登録';
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (hours === 0) return `${remainder}分`;
  return `${hours}時間${remainder > 0 ? `${remainder}分` : ''}`;
}

function formatVerifiedAt(value: string | null): string {
  if (!value) return '未登録';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '未登録';
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

function RecommendationCard({ recommendation }: { recommendation: MountainRecommendation }) {
  const { highlightPlaces } = useHomeFilter();
  const featureTags = recommendation.facts.featureTags
    .map((tag) => FEATURE_LABELS[tag])
    .filter((label): label is string => Boolean(label));
  const relatedPlaceIds = [
    recommendation.mountainId,
    ...recommendation.sacredPlaces.map(({ id }) => id),
  ];

  const showOnMap = () => {
    highlightPlaces(relatedPlaceIds);
    document.getElementById('main-map')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <article className="border-gray-scale rounded-2xl border bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-secondary text-xs font-bold">{recommendation.facts.prefecture}</p>
          <h3 className="text-txt-main font-zen-antique-soft mt-0.5 text-xl font-bold">
            {recommendation.mountainName}
          </h3>
          <p className="text-txt-main/65 mt-1 text-xs">
            標高 {recommendation.facts.elevation ?? '未登録'}
            {recommendation.facts.elevation !== null ? 'm' : ''} ・{' '}
            {recommendation.facts.difficulty
              ? (DIFFICULTY_LABELS[recommendation.facts.difficulty] ??
                recommendation.facts.difficulty)
              : '難易度 未登録'}
          </p>
        </div>
        {featureTags.length > 0 && (
          <div className="flex flex-wrap justify-end gap-1">
            {featureTags.map((tag) => (
              <span
                key={tag}
                className="bg-bg text-txt-main rounded-full px-2.5 py-1 text-xs font-bold"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <dl className="bg-gray-light mt-4 grid grid-cols-1 gap-3 rounded-xl p-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-txt-main/60 flex items-center gap-1 text-xs">
            <Clock3 aria-hidden="true" size={14} /> 往復所要時間
          </dt>
          <dd className="text-txt-main mt-1 font-bold">
            {formatMinutes(recommendation.facts.roundTripMinutes)}
          </dd>
        </div>
        <div>
          <dt className="text-txt-main/60 text-xs">日帰り</dt>
          <dd className="text-txt-main mt-1 font-bold">
            {recommendation.facts.dayTripSuitable === null
              ? '未登録'
              : recommendation.facts.dayTripSuitable
                ? '可'
                : '不可'}
          </dd>
        </div>
        <div>
          <dt className="text-txt-main/60 flex items-center gap-1 text-xs">
            <TrainFront aria-hidden="true" size={14} /> 公共交通
          </dt>
          <dd className="text-txt-main mt-1 font-bold">
            {recommendation.facts.publicTransportAccess
              ? PUBLIC_TRANSPORT_LABELS[recommendation.facts.publicTransportAccess]
              : '未登録'}
          </dd>
        </div>
      </dl>

      {recommendation.facts.publicTransportNotes && (
        <p className="text-txt-main/70 mt-2 text-xs">
          交通メモ：{recommendation.facts.publicTransportNotes}
        </p>
      )}

      <div className="mt-4">
        <p className="text-txt-main text-sm font-bold">おすすめの理由</p>
        <p className="text-txt-main/80 mt-1 text-sm leading-relaxed">{recommendation.reason}</p>
      </div>

      <div className="mt-4">
        <p className="text-txt-main text-sm font-bold">関連聖地</p>
        {recommendation.sacredPlaces.length > 0 ? (
          <ul className="mt-2 space-y-2">
            {recommendation.sacredPlaces.map((place) => (
              <li
                key={place.id}
                className="border-gray-scale flex items-center justify-between gap-3 border-b pb-2 last:border-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-txt-main truncate text-sm">{place.name}</p>
                  {(place.type || place.workTitle) && (
                    <p className="text-txt-main/60 truncate text-xs">
                      {place.type ? SACRED_SITE_TYPE_LABELS[place.type] : ''}
                      {place.type && place.workTitle ? '・' : ''}
                      {place.workTitle ?? ''}
                    </p>
                  )}
                </div>
                <Link
                  href={`/sacred-places/${place.id}`}
                  className="text-secondary shrink-0 text-sm font-bold underline underline-offset-2"
                >
                  詳細を見る
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-txt-main/60 mt-1 text-sm">関連聖地は登録されていません。</p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-txt-main/55 text-xs">
          情報確認日：{formatVerifiedAt(recommendation.facts.verifiedAt)}
        </p>
        <button
          type="button"
          onClick={showOnMap}
          disabled={relatedPlaceIds.length === 0}
          className="border-secondary text-secondary flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
        >
          <MapPin aria-hidden="true" size={15} /> 地図で見る
        </button>
      </div>
    </article>
  );
}

type AiRecommendationSearchProps = {
  onUseNormalSearch: (keyword: string) => void;
};

export function AiRecommendationSearch({ onUseNormalSearch }: AiRecommendationSearchProps) {
  const { clearHighlightedPlaces } = useHomeFilter();
  const [query, setQuery] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [serviceError, setServiceError] = useState<string | null>(null);
  const [response, setResponse] = useState<MountainRecommendationResponse | null>(null);
  const [removedChipIds, setRemovedChipIds] = useState<string[]>([]);

  const chips = conditionChips(response?.interpretedConditions ?? null).filter(
    ({ id }) => !removedChipIds.includes(id),
  );

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      setValidationMessage('おすすめの条件を入力してください。');
      return;
    }

    setValidationMessage(null);
    setServiceError(null);
    setResponse(null);
    setRemovedChipIds([]);
    clearHighlightedPlaces();
    setIsSubmitting(true);
    try {
      setResponse(await fetchMountainRecommendations(trimmedQuery));
    } catch {
      setServiceError(
        'AI推薦を利用できませんでした。時間をおいて試すか、通常検索をご利用ください。',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-3 sm:p-4">
      <form onSubmit={submit} noValidate>
        <label htmlFor="ai-recommend-query" className="text-txt-main text-sm font-bold">
          どんな山に行きたいですか？
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <textarea
            id="ai-recommend-query"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              if (validationMessage) setValidationMessage(null);
            }}
            maxLength={MAX_QUERY_LENGTH}
            rows={3}
            aria-describedby="ai-query-help ai-query-count ai-query-error"
            aria-invalid={Boolean(validationMessage)}
            placeholder="例：東京から公共交通で行けて、日帰りで紅葉と展望を楽しめる初心者向けの山"
            className="border-gray-scale bg-gray-light text-txt-main placeholder:text-txt-main/45 focus:border-secondary min-h-24 flex-1 resize-y rounded-xl border px-4 py-3 text-sm leading-relaxed focus:outline-none"
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-secondary text-txt-sub flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold disabled:cursor-wait disabled:opacity-60 sm:w-auto sm:min-w-36 sm:self-stretch"
          >
            <Sparkles aria-hidden="true" size={17} />
            {isSubmitting ? 'おすすめを探しています...' : 'おすすめを探す'}
          </button>
        </div>
        <div className="mt-1 flex flex-wrap items-start justify-between gap-x-3 gap-y-1 text-xs">
          <p id="ai-query-help" className="text-txt-main/60">
            地域、所要時間、交通手段、季節、難易度などを自由に入力できます。
          </p>
          <p id="ai-query-count" className="text-txt-main/55 shrink-0" aria-live="polite">
            {query.length}/{MAX_QUERY_LENGTH}文字
          </p>
        </div>
        {validationMessage && (
          <p id="ai-query-error" role="alert" className="mt-2 text-sm text-red-700">
            {validationMessage}
          </p>
        )}
      </form>

      {chips.length > 0 && (
        <div className="mt-5" aria-label="AIが解釈した条件">
          <div className="flex items-center justify-between gap-2">
            <p className="text-txt-main text-sm font-bold">AIが解釈した条件</p>
            <p className="text-txt-main/55 text-xs">×で条件表示を編集できます</p>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {chips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setRemovedChipIds((current) => [...current, chip.id])}
                aria-label={`${chip.label}を条件から外す`}
                className="bg-primary/35 text-txt-main flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold"
              >
                {chip.label} <X aria-hidden="true" size={13} />
              </button>
            ))}
          </div>
        </div>
      )}

      {serviceError && (
        <div role="alert" className="border-momiji/40 bg-bg/45 mt-5 rounded-xl border p-4">
          <p className="text-txt-main text-sm">{serviceError}</p>
          <button
            type="button"
            onClick={() => onUseNormalSearch(query.trim())}
            className="text-secondary mt-3 text-sm font-bold underline underline-offset-2"
          >
            通常検索で探す
          </button>
        </div>
      )}

      {response?.fallback && (
        <div role="status" className="border-gray-scale bg-gray-light mt-5 rounded-xl border p-4">
          <p className="text-txt-main text-sm">{FALLBACK_MESSAGES[response.fallback.reason]}</p>
          <button
            type="button"
            onClick={() => onUseNormalSearch(response.fallback!.keyword)}
            className="text-secondary mt-3 text-sm font-bold underline underline-offset-2"
          >
            この言葉で通常検索する
          </button>
        </div>
      )}

      {response && response.recommendations.length > 0 && (
        <div className="mt-6" aria-live="polite">
          <p className="text-txt-main mb-3 text-sm font-bold">
            登録済みの山から{response.recommendations.length}件見つかりました
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            {response.recommendations.slice(0, 5).map((recommendation) => (
              <RecommendationCard key={recommendation.mountainId} recommendation={recommendation} />
            ))}
          </div>
          <div className="bg-accent/15 text-txt-main/75 mt-4 rounded-xl p-3 text-xs leading-relaxed">
            <p>
              日帰り可否は登山口からの往復所要時間を基準とし、出発地から登山口までの移動時間は含みません。
            </p>
            <p className="mt-1">
              公共交通の区分は情報確認日時点の目安で、リアルタイムの運行を保証するものではありません。
            </p>
            <p className="mt-2">{response.disclaimer}</p>
          </div>
        </div>
      )}
    </div>
  );
}
