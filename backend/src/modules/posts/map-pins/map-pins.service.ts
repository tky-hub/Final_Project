import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { FindMapPinsQueryDto } from './dto/find-map-pins-query.dto';
import { MapPinDto } from './dto/map-pin.dto';

@Injectable()
export class MapPinsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 地図表示用のピン一覧を取得する（bounding box・聖地IDでの絞り込み対応）。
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

    const sites = await this.prisma.sacredSite.findMany({
      where: {
        OR: [{ createdBy: null }, { posts: { some: { deletedAt: null } } }],
        ...(query.siteId && { id: query.siteId }),
        ...(hasBoundingBox && {
          latitude: { gte: query.swLat, lte: query.neLat },
          longitude: { gte: query.swLng, lte: query.neLng },
        }),
      },
    });

    return sites.map((site) => ({
      id: site.id,
      name: site.name,
      prefecture: site.prefecture,
      lat: Number(site.latitude),
      lng: Number(site.longitude),
      isSeed: site.createdBy === null,
    }));
  }
}
