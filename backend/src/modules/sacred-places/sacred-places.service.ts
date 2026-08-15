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
      isPublished: true,
      ...(category ? { categoryId: category } : {}),
      ...(keyword
        ? {
            OR: [
              { name: { contains: keyword, mode: 'insensitive' } },
              { description: { contains: keyword, mode: 'insensitive' } },
              { prefecture: { contains: keyword, mode: 'insensitive' } },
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
        mountainId: true,
        createdBy: true,
      },
    });

    const mapped = sites.map((site) => ({
      id: site.id,
      name: site.name,
      prefecture: site.prefecture,
      lat: Number(site.latitude),
      lng: Number(site.longitude),
      thumbnailUrl: site.thumbnailUrl,
      categoryId: site.categoryId,
      mountainId: site.mountainId,
      authorId: site.createdBy,
      isSeed: site.createdBy === null,
    }));

    return mapped.sort((a, b) => Number(b.isSeed) - Number(a.isSeed));
  }

  async findOne(id: string) {
    const site = await this.prisma.sacredSite.findUnique({
      where: { id, isPublished: true },
      select: {
        id: true,
        name: true,
        prefecture: true,
        thumbnailUrl: true,
        description: true,
        mountainId: true,
        createdBy: true,
        posts: {
          where: { deletedAt: null },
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
      mountainId: site.mountainId,
      latestPost: site.posts[0]
        ? { id: site.posts[0].id, publishedAt: site.posts[0].postedAt }
        : null,
      isSeed: site.createdBy === null,
    };
  }

  async findDetail(id: string) {
    const site = await this.prisma.sacredSite.findUnique({
      where: { id, isPublished: true },
      select: {
        id: true,
        name: true,
        prefecture: true,
        description: true,
        thumbnailUrl: true,
        annictWorkId: true,
        category: {
          select: { id: true, name: true, sortOrder: true },
        },
        mountain: {
          select: {
            id: true,
            name: true,
            elevation: true,
            difficulty: true,
            recommendedSeason: true,
            mountainEquipment: {
              select: {
                requiredLevel: true,
                equipment: { select: { name: true } },
              },
              orderBy: { equipment: { name: 'asc' } },
            },
          },
        },
        posts: {
          where: { deletedAt: null },
          orderBy: { postedAt: 'desc' },
          select: {
            id: true,
            userId: true,
            photoUrl: true,
            caption: true,
            postedAt: true,
            user: {
              select: {
                name: true,
                profile: { select: { nickname: true } },
              },
            },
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
      prefecture: site.prefecture,
      description: site.description,
      photoUrl: site.thumbnailUrl,
      category: site.category,
      annictWorkId: site.annictWorkId,
      mountain: site.mountain
        ? {
            id: site.mountain.id,
            name: site.mountain.name,
            elevation: site.mountain.elevation,
            difficulty: site.mountain.difficulty,
            recommendedSeason: site.mountain.recommendedSeason,
          }
        : null,
      packingList:
        site.mountain?.mountainEquipment.map((item) => ({
          equipmentName: item.equipment.name,
          requiredLevel: item.requiredLevel,
        })) ?? [],
      posts: site.posts.map((post) => ({
        id: post.id,
        userId: post.userId,
        nickname: post.user.profile?.nickname ?? post.user.name,
        photoUrl: post.photoUrl,
        caption: post.caption,
        publishedAt: post.postedAt,
      })),
    };
  }
}
