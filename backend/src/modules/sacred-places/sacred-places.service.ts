import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { FindSacredPlacesQueryDto } from './dto/find-sacred-places-query.dto';

@Injectable()
export class SacredPlacesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: FindSacredPlacesQueryDto) {
    const { category, keyword } = query;

    const where: Prisma.SacredSiteWhereInput = {
      ...(category ? { categoryId: category } : {}),
      ...(keyword
        ? {
            OR: [
              { name: { contains: keyword, mode: 'insensitive' } },
              { description: { contains: keyword, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const sites = await this.prisma.sacredSite.findMany({
      where,
      select: {
        id: true,
        name: true,
        prefecture: true,
        latitude: true,
        longitude: true,
        thumbnailUrl: true,
        categoryId: true,
        createdBy: true,
      },
    });

    const mapped = sites.map((site) => ({
      id: site.id,
      name: site.name,
      prefecture: site.prefecture,
      lat: site.latitude,
      lng: site.longitude,
      thumbnailUrl: site.thumbnailUrl,
      categoryId: site.categoryId,
      isSeed: site.createdBy === null,
    }));

    return mapped.sort((a, b) => Number(b.isSeed) - Number(a.isSeed));
  }

  async findOne(id: string) {
    const site = await this.prisma.sacredSite.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        prefecture: true,
        thumbnailUrl: true,
        description: true,
        createdBy: true,
        posts: {
          orderBy: { postedAt: 'desc' },
          take: 1,
          select: { id: true, postedAt: true },
        },
      },
    });

    if (!site) {
      return null;
    }

    return {
      id: site.id,
      name: site.name,
      prefecture: site.prefecture,
      photoUrl: site.thumbnailUrl,
      description: site.description,
      latestPost: site.posts[0]
        ? { id: site.posts[0].id, publishedAt: site.posts[0].postedAt }
        : null,
      isSeed: site.createdBy === null,
    };
  }

  async findDetail(id: string) {
    const site = await this.prisma.sacredSite.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        description: true,
        mountain: {
          select: {
            equipmentSummary: true,
          },
        },
      },
    });

    if (!site) {
      return null;
    }

    return {
      id: site.id,
      name: site.name,
      description: site.description,
      // 天気連携（別Issue）が未実装のため、現時点ではnullを返す
      weather: null,
      // mountains.equipment_summary（④のAI連携で埋まる想定）。山を伴わない聖地はnull
      packingList: site.mountain?.equipmentSummary ?? null,
      category: null,
      annictWorkId: null,
    };
  }
}
