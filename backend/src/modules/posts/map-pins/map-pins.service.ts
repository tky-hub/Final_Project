import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { normalizePrefecture } from '../../../common/prefectures';
import { PrismaService } from '../../../prisma/prisma.service';
import { FindMapPinsQueryDto } from './dto/find-map-pins-query.dto';
import { MapPinDto } from './dto/map-pin.dto';

@Injectable()
export class MapPinsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 公開中の山を1座1ピンで取得し、投稿のあるユーザー作成聖地を追加する。
   * bounding box・聖地IDでの絞り込みにも対応する。
   *
   * 【bounding boxについて】
   * neLat/neLng/swLat/swLngが4つとも指定された場合のみ、範囲での絞り込みを行う。
   * 一部だけ指定された場合は、bounding boxでの絞り込みは行わない
   * （中途半端な範囲指定は意図しない結果を招くため）。
   */
  async findAll(query: FindMapPinsQueryDto): Promise<MapPinDto[]> {
    const hasBoundingBox =
      query.neLat !== undefined &&
      query.neLng !== undefined &&
      query.swLat !== undefined &&
      query.swLng !== undefined;

    const rawKeyword = query.keyword?.trim() || null;
    const keyword = rawKeyword ? (normalizePrefecture(rawKeyword) ?? rawKeyword) : null;
    const visibleSiteBase: Prisma.SacredSiteWhereInput = {
      isPublished: true,
      OR: [{ createdBy: null }, { posts: { some: { deletedAt: null } } }],
      ...(query.siteId && { id: query.siteId }),
    };

    const siteKeywordFilter: Prisma.SacredSiteWhereInput | undefined = keyword
      ? {
          OR: [
            { name: { contains: keyword, mode: 'insensitive' } },
            { prefecture: { contains: keyword, mode: 'insensitive' } },
            { description: { contains: keyword, mode: 'insensitive' } },
            { annictWorkId: { contains: keyword, mode: 'insensitive' } },
            { mountain: { is: { name: { contains: keyword, mode: 'insensitive' } } } },
            { category: { is: { name: { contains: keyword, mode: 'insensitive' } } } },
            {
              references: {
                some: {
                  OR: [
                    { title: { contains: keyword, mode: 'insensitive' } },
                    { note: { contains: keyword, mode: 'insensitive' } },
                  ],
                },
              },
            },
          ],
        }
      : undefined;
    const siteCategoryFilter: Prisma.SacredSiteWhereInput | undefined = query.category
      ? { categoryId: query.category }
      : undefined;
    const siteFilters = [siteKeywordFilter, siteCategoryFilter].filter(
      (filter): filter is Prisma.SacredSiteWhereInput => Boolean(filter),
    );
    const visibleSiteWhere: Prisma.SacredSiteWhereInput = {
      ...visibleSiteBase,
      ...(siteFilters.length > 0 ? { AND: siteFilters } : {}),
    };

    const mountainFilters: Prisma.MountainWhereInput[] = [];
    if (keyword) {
      mountainFilters.push({
        OR: [
          { name: { contains: keyword, mode: 'insensitive' } },
          { nameKana: { contains: keyword, mode: 'insensitive' } },
          { prefecture: { contains: keyword, mode: 'insensitive' } },
          {
            sacredSites: {
              some: { ...visibleSiteBase, AND: [siteKeywordFilter!] },
            },
          },
        ],
      });
    }
    if (siteCategoryFilter) {
      mountainFilters.push({
        sacredSites: { some: { ...visibleSiteBase, AND: [siteCategoryFilter] } },
      });
    }

    const userSiteWhere: Prisma.SacredSiteWhereInput = {
      isPublished: true,
      createdBy: { not: null },
      posts: { some: { deletedAt: null } },
      ...(query.siteId && { id: query.siteId }),
      ...(siteFilters.length > 0 ? { AND: siteFilters } : {}),
      ...(hasBoundingBox && {
        latitude: { gte: query.swLat, lte: query.neLat },
        longitude: { gte: query.swLng, lte: query.neLng },
      }),
    };

    const [mountains, userSites] = await Promise.all([
      this.prisma.mountain.findMany({
        where: {
          isPublished: true,
          ...(query.siteId && { sacredSites: { some: visibleSiteWhere } }),
          ...(mountainFilters.length > 0 ? { AND: mountainFilters } : {}),
          ...(hasBoundingBox && {
            latitude: { gte: query.swLat, lte: query.neLat },
            longitude: { gte: query.swLng, lte: query.neLng },
          }),
        },
        include: {
          sacredSites: {
            where: visibleSiteWhere,
            orderBy: { id: 'asc' },
            select: { id: true },
          },
          posts: {
            where: {
              deletedAt: null,
              AND: [{ photoUrl: { not: null } }, { photoUrl: { not: '' } }],
            },
            orderBy: [{ postedAt: 'desc' }, { id: 'desc' }],
            select: { photoUrl: true },
            take: 1,
          },
        },
        orderBy: { nameKana: 'asc' },
      }),
      this.prisma.sacredSite.findMany({
        where: userSiteWhere,
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    const mountainPins: MapPinDto[] = mountains.map((mountain) => ({
      id: mountain.id,
      kind: 'mountain' as const,
      mountainId: mountain.id,
      name: mountain.name,
      prefecture: mountain.prefecture,
      elevation: mountain.elevation,
      lat: Number(mountain.latitude),
      lng: Number(mountain.longitude),
      siteId: mountain.sacredSites[0]?.id ?? null,
      siteIds: mountain.sacredSites.map((site) => site.id),
      thumbnailUrl: mountain.posts[0]?.photoUrl?.trim() || null,
      isSeed: true,
      authorId: null,
    }));

    const userSitePins: MapPinDto[] = userSites.map((site) => ({
      id: site.id,
      kind: 'sacred-site',
      mountainId: site.mountainId,
      name: site.name,
      prefecture: site.prefecture,
      elevation: null,
      lat: Number(site.latitude),
      lng: Number(site.longitude),
      siteId: site.id,
      siteIds: [site.id],
      thumbnailUrl: site.thumbnailUrl,
      isSeed: false,
      authorId: site.createdBy,
    }));

    return [...mountainPins, ...userSitePins];
  }
}
