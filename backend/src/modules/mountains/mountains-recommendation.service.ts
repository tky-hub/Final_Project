import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { buildRecommendationDataWhere } from '../../ai/recommendation/recommendation-data';
import { PrismaService } from '../../prisma/prisma.service';
import type { RecommendMountainsDto } from './dto/recommend-mountains.dto';
import { RecommendationConditionExtractorService } from './recommendation-condition-extractor.service';
import {
  hasRecommendationConditions,
  type RecommendationConditions,
  type RecommendationFeature,
  type Season,
} from './recommendation-conditions';

export const MOUNTAIN_RECOMMENDATION_DISCLAIMER =
  'この推薦は情報提供であり、危険度、天候、登山道の状態、登山可否を保証しません。最新の天候・交通・登山道情報とご自身の体力・装備を確認して判断してください。';

const SEASON_LABELS: Record<Season, string> = {
  spring: '春',
  summer: '夏',
  autumn: '秋',
  winter: '冬',
};

const FEATURE_LABELS: Record<RecommendationFeature, string> = {
  autumn_leaves: '紅葉',
  scenic_view: '展望',
};

const REGION_PREFECTURES: Record<string, readonly string[]> = {
  北海道: ['北海道'],
  東北: ['青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県'],
  関東: ['茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県'],
  甲信越: ['山梨県', '長野県', '新潟県'],
  北陸: ['富山県', '石川県', '福井県'],
  東海: ['岐阜県', '静岡県', '愛知県', '三重県'],
  中部: ['新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県'],
  近畿: ['三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県'],
  関西: ['三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県'],
  中国: ['鳥取県', '島根県', '岡山県', '広島県', '山口県'],
  四国: ['徳島県', '香川県', '愛媛県', '高知県'],
  九州: ['福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県'],
};

const mountainSelect = {
  id: true,
  name: true,
  nameKana: true,
  prefecture: true,
  elevation: true,
  difficulty: true,
  recommendedSeason: true,
  searchAttributes: {
    select: {
      roundTripMinutes: true,
      dayTripSuitable: true,
      publicTransportAccess: true,
      publicTransportNotes: true,
      sourceUrl: true,
      verifiedAt: true,
    },
  },
  tags: {
    select: { tagCode: true, sourceUrl: true, verifiedAt: true },
    orderBy: { tagCode: 'asc' as const },
  },
  references: {
    select: {
      sourceType: true,
      title: true,
      sourceUrl: true,
      verifiedAt: true,
    },
    orderBy: [{ sourceType: 'asc' as const }, { title: 'asc' as const }],
  },
  sacredSites: {
    select: {
      id: true,
      name: true,
      sacredSiteType: true,
      workTitle: true,
      references: {
        select: {
          sourceType: true,
          title: true,
          sourceUrl: true,
          verifiedAt: true,
        },
        orderBy: [{ sourceType: 'asc' as const }, { title: 'asc' as const }],
      },
    },
    orderBy: { name: 'asc' as const },
  },
} satisfies Prisma.MountainSelect;

type MountainCandidate = Prisma.MountainGetPayload<{ select: typeof mountainSelect }>;

type FallbackReason =
  'CONDITIONS_INSUFFICIENT' | 'NO_MATCHES' | 'AI_SERVICE_UNAVAILABLE' | 'AI_TIMEOUT';

@Injectable()
export class MountainsRecommendationService {
  private readonly logger = new Logger(MountainsRecommendationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly conditionExtractor: RecommendationConditionExtractorService,
  ) {}

  async recommend(dto: RecommendMountainsDto) {
    let conditions: RecommendationConditions;
    try {
      conditions = await this.conditionExtractor.extract(dto.query);
    } catch (error) {
      const timeout = error instanceof Error && error.message.includes('タイムアウト');
      this.logger.warn(`AI推薦の条件抽出に失敗しました: ${String(error)}`);
      return this.fallbackResponse(
        dto.query,
        null,
        timeout ? 'AI_TIMEOUT' : 'AI_SERVICE_UNAVAILABLE',
      );
    }

    if (!hasRecommendationConditions(conditions)) {
      return this.fallbackResponse(dto.query, conditions, 'CONDITIONS_INSUFFICIENT');
    }

    const sacredSiteWhere = this.buildSacredSiteWhere(conditions);
    const where = this.buildMountainWhere(conditions, sacredSiteWhere);
    const mountains = await this.prisma.mountain.findMany({
      where,
      select: {
        ...mountainSelect,
        sacredSites: {
          ...mountainSelect.sacredSites,
          where: sacredSiteWhere ?? { mountainId: { not: null } },
        },
      },
      orderBy: [{ prefecture: 'asc' }, { nameKana: 'asc' }, { id: 'asc' }],
      take: dto.limit ?? 5,
    });

    if (mountains.length === 0) {
      return this.fallbackResponse(dto.query, conditions, 'NO_MATCHES');
    }

    return {
      interpretedConditions: conditions,
      recommendations: mountains.map((mountain) => this.mapRecommendation(mountain, conditions)),
      fallback: null,
      disclaimer: MOUNTAIN_RECOMMENDATION_DISCLAIMER,
    };
  }

  private buildMountainWhere(
    conditions: RecommendationConditions,
    sacredSiteWhere: Prisma.SacredSiteWhereInput | undefined,
  ): Prisma.MountainWhereInput {
    const base = buildRecommendationDataWhere({
      maxRoundTripMinutes: conditions.maxRoundTripMinutes ?? undefined,
      dayTrip: conditions.dayTrip === true,
      publicTransport: conditions.publicTransport === 'required',
      features: conditions.features,
    });
    const searchAttributes = (
      base.searchAttributes as Prisma.MountainSearchAttributesNullableScalarRelationFilter
    ).is as Prisma.MountainSearchAttributesWhereInput;

    if (conditions.dayTrip === false) searchAttributes.dayTripSuitable = false;

    const area = conditions.area?.replace(/地方$/, '') ?? null;
    const regionPrefectures = area ? REGION_PREFECTURES[area] : undefined;

    return {
      ...base,
      ...(regionPrefectures
        ? {
            OR: regionPrefectures.map((prefecture) => ({
              prefecture: { contains: prefecture, mode: 'insensitive' as const },
            })),
          }
        : area
          ? { prefecture: { contains: area, mode: 'insensitive' } }
          : {}),
      ...(conditions.difficulty ? { difficulty: conditions.difficulty } : {}),
      ...(conditions.season
        ? { recommendedSeason: { contains: SEASON_LABELS[conditions.season] } }
        : {}),
      ...(conditions.minElevation !== null || conditions.maxElevation !== null
        ? {
            elevation: {
              ...(conditions.minElevation !== null ? { gte: conditions.minElevation } : {}),
              ...(conditions.maxElevation !== null ? { lte: conditions.maxElevation } : {}),
            },
          }
        : {}),
      ...(conditions.hasSacredSites === false
        ? { sacredSites: { none: { mountainId: { not: null } } } }
        : sacredSiteWhere
          ? { sacredSites: { some: sacredSiteWhere } }
          : {}),
    };
  }

  private buildSacredSiteWhere(
    conditions: RecommendationConditions,
  ): Prisma.SacredSiteWhereInput | undefined {
    const needsSacredSite =
      conditions.hasSacredSites === true ||
      conditions.sacredSiteTypes.length > 0 ||
      conditions.workTitle !== null;
    if (!needsSacredSite) return undefined;

    return {
      mountainId: { not: null },
      ...(conditions.sacredSiteTypes.length > 0
        ? { sacredSiteType: { in: conditions.sacredSiteTypes } }
        : {}),
      ...(conditions.workTitle
        ? { workTitle: { contains: conditions.workTitle, mode: 'insensitive' } }
        : {}),
    };
  }

  private mapRecommendation(mountain: MountainCandidate, conditions: RecommendationConditions) {
    const attributes = mountain.searchAttributes!;
    const matchedConditions = this.matchedConditions(mountain, conditions);

    return {
      mountainId: mountain.id,
      mountainName: mountain.name,
      matchedConditions,
      facts: {
        prefecture: mountain.prefecture,
        elevation: mountain.elevation,
        difficulty: mountain.difficulty,
        recommendedSeason: mountain.recommendedSeason,
        roundTripMinutes: attributes.roundTripMinutes,
        dayTripSuitable: attributes.dayTripSuitable,
        publicTransportAccess: attributes.publicTransportAccess,
        publicTransportNotes: attributes.publicTransportNotes,
        featureTags: mountain.tags.map(({ tagCode }) => tagCode),
        verifiedAt: attributes.verifiedAt.toISOString(),
        sources: [
          {
            sourceType: 'route_attributes',
            sourceUrl: attributes.sourceUrl,
            verifiedAt: attributes.verifiedAt.toISOString(),
          },
          ...mountain.tags.map(({ tagCode, sourceUrl, verifiedAt }) => ({
            sourceType: `feature:${tagCode}`,
            sourceUrl,
            verifiedAt: verifiedAt.toISOString(),
          })),
          ...mountain.references.map(({ verifiedAt, ...reference }) => ({
            ...reference,
            verifiedAt: verifiedAt.toISOString(),
          })),
        ],
      },
      reason: `登録済みの構造化情報で、${matchedConditions.join('、')}の条件に一致します。`,
      sacredPlaces: mountain.sacredSites.map((site) => ({
        id: site.id,
        name: site.name,
        type: site.sacredSiteType,
        workTitle: site.workTitle,
        officialReferences: site.references.map(({ verifiedAt, ...reference }) => ({
          ...reference,
          verifiedAt: verifiedAt.toISOString(),
        })),
      })),
    };
  }

  private matchedConditions(
    mountain: MountainCandidate,
    conditions: RecommendationConditions,
  ): string[] {
    const matched: string[] = [];
    if (conditions.area) matched.push(`エリア:${mountain.prefecture}`);
    if (conditions.difficulty) matched.push(`難易度:${conditions.difficulty}`);
    if (conditions.season) matched.push(`季節:${SEASON_LABELS[conditions.season]}`);
    if (conditions.minElevation !== null) matched.push(`標高${conditions.minElevation}m以上`);
    if (conditions.maxElevation !== null) matched.push(`標高${conditions.maxElevation}m以下`);
    if (conditions.maxRoundTripMinutes !== null)
      matched.push(`往復${conditions.maxRoundTripMinutes}分以内`);
    if (conditions.dayTrip !== null) matched.push(conditions.dayTrip ? '日帰り可' : '宿泊向け');
    if (conditions.publicTransport === 'required')
      matched.push(`公共交通:${mountain.searchAttributes!.publicTransportAccess}`);
    matched.push(...conditions.features.map((feature) => FEATURE_LABELS[feature]));
    if (conditions.hasSacredSites === true) matched.push('山に紐づく聖地あり');
    if (conditions.hasSacredSites === false) matched.push('山に紐づく聖地なし');
    if (conditions.sacredSiteTypes.length > 0)
      matched.push(`聖地種別:${conditions.sacredSiteTypes.join('/')}`);
    if (conditions.workTitle) matched.push(`作品:${conditions.workTitle}`);
    return matched;
  }

  private fallbackResponse(
    query: string,
    conditions: RecommendationConditions | null,
    reason: FallbackReason,
  ) {
    return {
      interpretedConditions: conditions,
      recommendations: [],
      fallback: {
        useNormalSearch: true,
        reason,
        keyword: query,
        endpoint: `/api/sacred-places?keyword=${encodeURIComponent(query)}`,
      },
      disclaimer: MOUNTAIN_RECOMMENDATION_DISCLAIMER,
    };
  }
}
