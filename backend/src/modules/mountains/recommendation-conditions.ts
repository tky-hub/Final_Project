import type { SacredSiteType } from '../../seed/seed-data';
import { normalizeRecommendationArea, RECOMMENDATION_AREAS } from '../../common/prefectures';

export const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'] as const;
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export const PUBLIC_TRANSPORT_REQUIREMENTS = ['required', 'not_required'] as const;
export const RECOMMENDATION_FEATURES = ['autumn_leaves', 'scenic_view'] as const;
export const SACRED_SITE_TYPES = ['anime', 'drama', 'shrine', 'temple'] as const;

export type Difficulty = (typeof DIFFICULTIES)[number];
export type Season = (typeof SEASONS)[number];
export type PublicTransportRequirement = (typeof PUBLIC_TRANSPORT_REQUIREMENTS)[number];
export type RecommendationFeature = (typeof RECOMMENDATION_FEATURES)[number];

export interface RecommendationConditions {
  area: string | null;
  difficulty: Difficulty | null;
  season: Season | null;
  minElevation: number | null;
  maxElevation: number | null;
  maxRoundTripMinutes: number | null;
  dayTrip: boolean | null;
  publicTransport: PublicTransportRequirement | null;
  features: RecommendationFeature[];
  sacredSiteTypes: SacredSiteType[];
  workTitle: string | null;
  hasSacredSites: boolean | null;
}

export const RECOMMENDATION_CONDITIONS_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: [
    'area',
    'difficulty',
    'season',
    'minElevation',
    'maxElevation',
    'maxRoundTripMinutes',
    'dayTrip',
    'publicTransport',
    'features',
    'sacredSiteTypes',
    'workTitle',
    'hasSacredSites',
  ],
  properties: {
    area: { enum: [...RECOMMENDATION_AREAS, null] },
    difficulty: { enum: [...DIFFICULTIES, null] },
    season: { enum: [...SEASONS, null] },
    minElevation: { type: ['integer', 'null'], minimum: 0, maximum: 10000 },
    maxElevation: { type: ['integer', 'null'], minimum: 0, maximum: 10000 },
    maxRoundTripMinutes: { type: ['integer', 'null'], minimum: 1, maximum: 10080 },
    dayTrip: { type: ['boolean', 'null'] },
    publicTransport: { enum: [...PUBLIC_TRANSPORT_REQUIREMENTS, null] },
    features: {
      type: 'array',
      items: { enum: RECOMMENDATION_FEATURES },
    },
    sacredSiteTypes: {
      type: 'array',
      items: { enum: SACRED_SITE_TYPES },
    },
    workTitle: { type: ['string', 'null'], maxLength: 200 },
    hasSacredSites: { type: ['boolean', 'null'] },
  },
};

const CONDITION_KEYS = new Set(Object.keys(RECOMMENDATION_CONDITIONS_SCHEMA.properties as object));

function isNullableString(value: unknown, maxLength: number): value is string | null {
  return (
    value === null ||
    (typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength)
  );
}

function normalizeNullableString(value: unknown): unknown {
  return typeof value === 'string' && value.trim().toLowerCase() === 'null' ? null : value;
}

function isNullableInteger(
  value: unknown,
  minimum: number,
  maximum: number,
): value is number | null {
  return (
    value === null ||
    (typeof value === 'number' && Number.isInteger(value) && value >= minimum && value <= maximum)
  );
}

function isEnumOrNull<T extends string>(value: unknown, allowed: readonly T[]): value is T | null {
  return value === null || (typeof value === 'string' && allowed.includes(value as T));
}

function isEnumArray<T extends string>(value: unknown, allowed: readonly T[]): value is T[] {
  return (
    Array.isArray(value) &&
    value.every((item): item is T => typeof item === 'string' && allowed.includes(item as T)) &&
    new Set(value).size === value.length
  );
}

export function parseRecommendationConditions(json: string): RecommendationConditions {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('AIの条件抽出結果がJSONではありません');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('AIの条件抽出結果がオブジェクトではありません');
  }

  const value = parsed as Record<string, unknown>;
  value.area = normalizeNullableString(value.area);
  value.workTitle = normalizeNullableString(value.workTitle);
  if (typeof value.area === 'string') {
    const normalizedArea = normalizeRecommendationArea(value.area);
    if (!normalizedArea) {
      throw new Error('AIの地域条件が許可された都道府県・地方に適合しません');
    }
    value.area = normalizedArea;
  }
  if (Object.keys(value).some((key) => !CONDITION_KEYS.has(key))) {
    throw new Error('AIの条件抽出結果に未許可の項目があります');
  }

  if (
    !isNullableString(value.area, 50) ||
    !isEnumOrNull(value.difficulty, DIFFICULTIES) ||
    !isEnumOrNull(value.season, SEASONS) ||
    !isNullableInteger(value.minElevation, 0, 10000) ||
    !isNullableInteger(value.maxElevation, 0, 10000) ||
    !isNullableInteger(value.maxRoundTripMinutes, 1, 10080) ||
    !(value.dayTrip === null || typeof value.dayTrip === 'boolean') ||
    !isEnumOrNull(value.publicTransport, PUBLIC_TRANSPORT_REQUIREMENTS) ||
    !isEnumArray(value.features, RECOMMENDATION_FEATURES) ||
    !isEnumArray(value.sacredSiteTypes, SACRED_SITE_TYPES) ||
    !isNullableString(value.workTitle, 200) ||
    !(value.hasSacredSites === null || typeof value.hasSacredSites === 'boolean')
  ) {
    throw new Error('AIの条件抽出結果が許可されたスキーマに適合しません');
  }

  if (
    value.minElevation !== null &&
    value.maxElevation !== null &&
    value.minElevation > value.maxElevation
  ) {
    throw new Error('AIの標高条件の範囲が不正です');
  }

  if (
    value.hasSacredSites === false &&
    (value.sacredSiteTypes.length > 0 || value.workTitle !== null)
  ) {
    throw new Error('AIの聖地条件が矛盾しています');
  }

  return {
    area: value.area === null ? null : value.area.trim(),
    difficulty: value.difficulty,
    season: value.season,
    minElevation: value.minElevation,
    maxElevation: value.maxElevation,
    maxRoundTripMinutes: value.maxRoundTripMinutes,
    dayTrip: value.dayTrip,
    publicTransport: value.publicTransport,
    features: value.features,
    sacredSiteTypes: value.sacredSiteTypes,
    workTitle: value.workTitle === null ? null : value.workTitle.trim(),
    hasSacredSites: value.hasSacredSites,
  };
}

export function hasRecommendationConditions(conditions: RecommendationConditions): boolean {
  return (
    conditions.area !== null ||
    conditions.difficulty !== null ||
    conditions.season !== null ||
    conditions.minElevation !== null ||
    conditions.maxElevation !== null ||
    conditions.maxRoundTripMinutes !== null ||
    conditions.dayTrip !== null ||
    conditions.publicTransport === 'required' ||
    conditions.features.length > 0 ||
    conditions.sacredSiteTypes.length > 0 ||
    conditions.workTitle !== null ||
    conditions.hasSacredSites !== null
  );
}
