import {
  additionalMountainEquipment,
  additionalMountains,
  additionalSacredSites,
} from './additional-seed-data';
import {
  expandedMountainEquipment,
  expandedMountains,
  fujiSummitSacredSites,
  mountainReferences,
  sacredSiteReferences,
  yamanosusumeSacredSites,
} from './expanded-seed-data';
import { MAX_ROUND_TRIP_MINUTES } from '../ai/recommendation/recommendation-data';

export const ALLOWED_MOUNTAIN_TAG_CODES = ['autumn_leaves', 'scenic_view'] as const;
export const PUBLIC_TRANSPORT_ACCESS_VALUES = ['good', 'limited', 'none'] as const;
export const SACRED_SITE_TYPE_VALUES = ['anime', 'drama', 'shrine', 'temple'] as const;

export type MountainTagCode = (typeof ALLOWED_MOUNTAIN_TAG_CODES)[number];
export type PublicTransportAccess = (typeof PUBLIC_TRANSPORT_ACCESS_VALUES)[number];
export type SacredSiteType = (typeof SACRED_SITE_TYPE_VALUES)[number];

interface SeedSearchAttributes {
  roundTripMinutes: number | null;
  dayTripSuitable: boolean | null;
  publicTransportAccess: PublicTransportAccess | null;
  publicTransportNotes: string | null;
  sourceUrl: string;
  verifiedAt: string;
}

interface SeedMountainTag {
  tagCode: MountainTagCode;
  sourceUrl: string;
  verifiedAt: string;
}

export interface SeedMountain {
  id: string;
  recommendationEligible: boolean;
  name: string;
  nameKana: string;
  prefecture: string;
  elevation: number;
  difficulty: string;
  recommendedSeason: string;
  latitude: string;
  longitude: string;
  searchAttributes: SeedSearchAttributes;
  tags: SeedMountainTag[];
}

export interface SeedData {
  categories: Array<{ id: string; name: string; sortOrder: number }>;
  mountains: SeedMountain[];
  sacredSites: Array<{
    id: string;
    mountainId: string | null;
    name: string;
    categoryId: string;
    description: string;
    sacredSiteType: SacredSiteType | null;
    workTitle: string | null;
    prefecture: string;
    latitude: string;
    longitude: string;
    thumbnailUrl: string | null;
  }>;
  equipment: Array<{ id: string; name: string; icon: string }>;
  mountainEquipment: Array<{
    id: string;
    mountainId: string;
    equipmentId: string;
    requiredLevel: string;
  }>;
  announcements: Array<{
    id: string;
    title: string;
    content: string;
    mountainId: string | null;
    publishedAt: string;
  }>;
  mountainReferences: Array<{
    id: string;
    mountainId: string;
    sourceType: string;
    title: string;
    sourceUrl: string;
    note: string | null;
    verifiedAt: string;
  }>;
  sacredSiteReferences: Array<{
    id: string;
    siteId: string;
    sourceType: string;
    title: string;
    sourceUrl: string;
    note: string | null;
    verifiedAt: string;
  }>;
}

const VERIFIED_AT = '2026-08-10T00:00:00.000Z';

export const seedData: SeedData = {
  categories: [
    { id: '10000000-0000-4000-8000-000000000001', name: '神社・寺院', sortOrder: 10 },
    { id: '10000000-0000-4000-8000-000000000002', name: '自然・景勝地', sortOrder: 20 },
    { id: '10000000-0000-4000-8000-000000000003', name: 'ユーザー投稿', sortOrder: 999 },
  ],
  mountains: [
    {
      id: '20000000-0000-4000-8000-000000000001',
      recommendationEligible: true,
      name: '高尾山',
      nameKana: 'たかおさん',
      prefecture: '東京都',
      elevation: 599,
      difficulty: 'beginner',
      recommendedSeason: '春・秋',
      latitude: '35.625128',
      longitude: '139.243725',
      searchAttributes: {
        roundTripMinutes: 240,
        dayTripSuitable: true,
        publicTransportAccess: 'good',
        publicTransportNotes: '京王線高尾山口駅から登山口へ徒歩でアクセス可能。',
        sourceUrl:
          'https://www.gotokyo.org/jp/destinations/outlying-area/mt-takao-and-around/index.html',
        verifiedAt: VERIFIED_AT,
      },
      tags: [
        {
          tagCode: 'autumn_leaves',
          sourceUrl:
            'https://www.gotokyo.org/jp/destinations/outlying-area/mt-takao-and-around/index.html',
          verifiedAt: VERIFIED_AT,
        },
        {
          tagCode: 'scenic_view',
          sourceUrl:
            'https://www.gotokyo.org/jp/destinations/outlying-area/mt-takao-and-around/index.html',
          verifiedAt: VERIFIED_AT,
        },
      ],
    },
    {
      id: '20000000-0000-4000-8000-000000000002',
      recommendationEligible: true,
      name: '筑波山',
      nameKana: 'つくばさん',
      prefecture: '茨城県',
      elevation: 877,
      difficulty: 'beginner',
      recommendedSeason: '春・秋',
      latitude: '36.225365',
      longitude: '140.106674',
      searchAttributes: {
        roundTripMinutes: 210,
        dayTripSuitable: true,
        publicTransportAccess: 'good',
        publicTransportNotes: 'つくばセンターから筑波山シャトルバスを利用可能。',
        sourceUrl: 'https://www.city.tsukuba.lg.jp/tourism/tsukubasan/10947.html',
        verifiedAt: VERIFIED_AT,
      },
      tags: [
        {
          tagCode: 'autumn_leaves',
          sourceUrl: 'https://www.city.tsukuba.lg.jp/tourism/tsukubasan/index.html',
          verifiedAt: VERIFIED_AT,
        },
        {
          tagCode: 'scenic_view',
          sourceUrl: 'https://www.pref.ibaraki.jp/seikatsukankyo/shizen/shizen/corseguide.html',
          verifiedAt: VERIFIED_AT,
        },
      ],
    },
    ...additionalMountains,
    ...expandedMountains,
  ],
  sacredSites: [
    {
      id: '30000000-0000-4000-8000-000000000001',
      mountainId: '20000000-0000-4000-8000-000000000001',
      name: '高尾山薬王院',
      categoryId: '10000000-0000-4000-8000-000000000001',
      description: '高尾山の中腹に位置し、山岳信仰の歴史を伝える寺院。',
      sacredSiteType: 'temple',
      workTitle: null,
      prefecture: '東京都',
      latitude: '35.630913',
      longitude: '139.256189',
      thumbnailUrl: null,
    },
    {
      id: '30000000-0000-4000-8000-000000000002',
      mountainId: '20000000-0000-4000-8000-000000000002',
      name: '筑波山神社',
      categoryId: '10000000-0000-4000-8000-000000000001',
      description: '筑波山を御神体として仰ぐ、長い歴史を持つ神社。',
      sacredSiteType: 'shrine',
      workTitle: null,
      prefecture: '茨城県',
      latitude: '36.213333',
      longitude: '140.101944',
      thumbnailUrl: null,
    },
    ...additionalSacredSites,
    ...yamanosusumeSacredSites,
    ...fujiSummitSacredSites,
  ],
  equipment: [
    { id: '40000000-0000-4000-8000-000000000001', name: '登山靴', icon: 'hiking-boots' },
    { id: '40000000-0000-4000-8000-000000000002', name: 'レインウェア', icon: 'rainwear' },
    { id: '40000000-0000-4000-8000-000000000003', name: '飲料水', icon: 'water-bottle' },
    { id: '40000000-0000-4000-8000-000000000004', name: '防寒着', icon: 'jacket' },
  ],
  mountainEquipment: [
    {
      id: '50000000-0000-4000-8000-000000000001',
      mountainId: '20000000-0000-4000-8000-000000000001',
      equipmentId: '40000000-0000-4000-8000-000000000001',
      requiredLevel: '必須',
    },
    {
      id: '50000000-0000-4000-8000-000000000002',
      mountainId: '20000000-0000-4000-8000-000000000001',
      equipmentId: '40000000-0000-4000-8000-000000000002',
      requiredLevel: '必須',
    },
    {
      id: '50000000-0000-4000-8000-000000000003',
      mountainId: '20000000-0000-4000-8000-000000000002',
      equipmentId: '40000000-0000-4000-8000-000000000001',
      requiredLevel: '必須',
    },
    {
      id: '50000000-0000-4000-8000-000000000004',
      mountainId: '20000000-0000-4000-8000-000000000002',
      equipmentId: '40000000-0000-4000-8000-000000000003',
      requiredLevel: '必須',
    },
    ...additionalMountainEquipment,
    ...expandedMountainEquipment,
  ],
  announcements: [
    {
      id: '60000000-0000-4000-8000-000000000001',
      title: 'めぐり結び MVP版へようこそ',
      content: '掲載情報の確認日時と根拠を確認し、最新の現地情報も必ずご確認ください。',
      mountainId: null,
      publishedAt: '2025-01-01T00:00:00.000Z',
    },
  ],
  mountainReferences,
  sacredSiteReferences,
};

function assertHttpUrl(value: string, field: string): void {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${field} must be a valid URL`);
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error(`${field} must use http or https`);
  }
}

function assertVerifiedAt(value: string, field: string, now: Date): void {
  const verifiedAt = new Date(value);
  if (Number.isNaN(verifiedAt.getTime())) throw new Error(`${field} must be a valid timestamp`);
  if (verifiedAt > now) throw new Error(`${field} must not be in the future`);
}

export function validateSeedData(data: SeedData = seedData, now = new Date()): void {
  if (data.mountains.length === 0) throw new Error('at least one mountain is required');

  const ids = new Set<string>();
  for (const collection of [
    data.categories,
    data.mountains,
    data.sacredSites,
    data.equipment,
    data.mountainEquipment,
    data.announcements,
    data.mountainReferences,
    data.sacredSiteReferences,
  ]) {
    for (const item of collection) {
      if (ids.has(item.id)) throw new Error(`duplicate seed id: ${item.id}`);
      ids.add(item.id);
    }
  }

  const mountainIds = new Set(data.mountains.map((mountain) => mountain.id));
  const categoryIds = new Set(data.categories.map((category) => category.id));
  const equipmentIds = new Set(data.equipment.map((item) => item.id));
  const tagKeys = new Set<string>();
  const referenceKeys = new Set<string>();

  for (const mountain of data.mountains) {
    const attributes = mountain.searchAttributes;
    if (!attributes) throw new Error(`${mountain.name} is missing search attributes`);
    if (
      mountain.recommendationEligible &&
      (attributes.roundTripMinutes === null ||
        attributes.dayTripSuitable === null ||
        attributes.publicTransportAccess === null)
    ) {
      throw new Error(`${mountain.name} has incomplete AI recommendation attributes`);
    }
    if (
      attributes.roundTripMinutes !== null &&
      (!Number.isInteger(attributes.roundTripMinutes) ||
        attributes.roundTripMinutes < 1 ||
        attributes.roundTripMinutes > MAX_ROUND_TRIP_MINUTES)
    ) {
      throw new Error(`${mountain.name} has invalid roundTripMinutes`);
    }
    if (
      attributes.publicTransportAccess !== null &&
      !PUBLIC_TRANSPORT_ACCESS_VALUES.includes(attributes.publicTransportAccess)
    ) {
      throw new Error(`${mountain.name} has invalid publicTransportAccess`);
    }
    const hasRouteValue = attributes.roundTripMinutes !== null;
    if (
      hasRouteValue !== (attributes.dayTripSuitable !== null) ||
      hasRouteValue !== (attributes.publicTransportAccess !== null) ||
      hasRouteValue !== (attributes.publicTransportNotes !== null)
    ) {
      throw new Error(`${mountain.name} has incomplete route attributes`);
    }
    assertHttpUrl(attributes.sourceUrl, `${mountain.name}.searchAttributes.sourceUrl`);
    assertVerifiedAt(attributes.verifiedAt, `${mountain.name}.searchAttributes.verifiedAt`, now);

    for (const tag of mountain.tags) {
      if (!ALLOWED_MOUNTAIN_TAG_CODES.includes(tag.tagCode)) {
        throw new Error(`${mountain.name} has unsupported tagCode: ${tag.tagCode}`);
      }
      const key = `${mountain.id}:${tag.tagCode}`;
      if (tagKeys.has(key)) throw new Error(`duplicate mountain tag: ${key}`);
      tagKeys.add(key);
      assertHttpUrl(tag.sourceUrl, `${mountain.name}.${tag.tagCode}.sourceUrl`);
      assertVerifiedAt(tag.verifiedAt, `${mountain.name}.${tag.tagCode}.verifiedAt`, now);
    }
  }

  for (const site of data.sacredSites) {
    if (site.mountainId !== null && !mountainIds.has(site.mountainId))
      throw new Error(`${site.name} references an unknown mountain`);
    if (!categoryIds.has(site.categoryId))
      throw new Error(`${site.name} references an unknown category`);
    if (site.sacredSiteType !== null && !SACRED_SITE_TYPE_VALUES.includes(site.sacredSiteType))
      throw new Error(`${site.name} has invalid sacredSiteType`);
    if (site.workTitle !== null && !['anime', 'drama'].includes(site.sacredSiteType ?? ''))
      throw new Error(`${site.name} has workTitle without an anime/drama type`);
  }
  for (const item of data.mountainEquipment) {
    if (!mountainIds.has(item.mountainId))
      throw new Error(`${item.id} references an unknown mountain`);
    if (!equipmentIds.has(item.equipmentId))
      throw new Error(`${item.id} references unknown equipment`);
  }

  for (const reference of data.mountainReferences) {
    if (!mountainIds.has(reference.mountainId))
      throw new Error(`${reference.title} references an unknown mountain`);
    assertHttpUrl(reference.sourceUrl, `${reference.title}.sourceUrl`);
    assertVerifiedAt(reference.verifiedAt, `${reference.title}.verifiedAt`, now);
    const key = `${reference.mountainId}:${reference.sourceType}:${reference.sourceUrl}`;
    if (referenceKeys.has(key)) throw new Error(`duplicate mountain reference: ${key}`);
    referenceKeys.add(key);
  }
  const siteIds = new Set(data.sacredSites.map((site) => site.id));
  for (const reference of data.sacredSiteReferences) {
    if (!siteIds.has(reference.siteId))
      throw new Error(`${reference.title} references an unknown sacred site`);
    assertHttpUrl(reference.sourceUrl, `${reference.title}.sourceUrl`);
    assertVerifiedAt(reference.verifiedAt, `${reference.title}.verifiedAt`, now);
  }

  const mountainsWithEquipment = new Set(data.mountainEquipment.map((item) => item.mountainId));
  for (const mountain of data.mountains) {
    if (!mountainsWithEquipment.has(mountain.id)) {
      throw new Error(`${mountain.name} is missing mountain equipment`);
    }
  }
}
