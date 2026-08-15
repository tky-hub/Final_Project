import { Injectable } from '@nestjs/common';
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

    const visibleSiteWhere = {
      isPublished: true,
      OR: [{ createdBy: null }, { posts: { some: { deletedAt: null } } }],
      ...(query.siteId && { id: query.siteId }),
    };

    const userSiteWhere = {
      isPublished: true,
      createdBy: { not: null },
      posts: { some: { deletedAt: null } },
      ...(query.siteId && { id: query.siteId }),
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
      thumbnailUrl: null,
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
