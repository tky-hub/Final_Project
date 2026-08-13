import { Injectable } from '@nestjs/common';
import { AppException } from '../../common/exceptions/app-exception';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class FavoritesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string) {
    const favorites = await this.prisma.favoriteMountain.findMany({
      where: { userId },
      select: {
        mountainId: true,
        mountain: { select: { name: true } },
      },
      orderBy: [{ createdAt: 'desc' }, { mountainId: 'asc' }],
    });

    return {
      favorites: favorites.map((favorite) => ({
        mountainId: favorite.mountainId,
        mountainName: favorite.mountain.name,
      })),
      count: favorites.length,
    };
  }

  async add(userId: string, mountainId: string) {
    const mountain = await this.prisma.mountain.findUnique({
      where: { id: mountainId },
      select: { id: true },
    });

    if (!mountain) {
      throw AppException.notFound('山が見つかりません');
    }

    await this.prisma.favoriteMountain.upsert({
      where: { userId_mountainId: { userId, mountainId } },
      create: { userId, mountainId },
      update: {},
    });

    return { status: 'added' as const };
  }

  async remove(userId: string, mountainId: string) {
    await this.prisma.favoriteMountain.deleteMany({ where: { userId, mountainId } });
    return { status: 'removed' as const };
  }

  async findSacredPlaces(mountainId: string) {
    const mountain = await this.prisma.mountain.findUnique({
      where: { id: mountainId },
      select: {
        sacredSites: {
          select: { id: true, name: true },
          orderBy: [{ name: 'asc' }, { id: 'asc' }],
        },
      },
    });

    if (!mountain) {
      throw AppException.notFound('山が見つかりません');
    }

    return { sites: mountain.sacredSites, count: mountain.sacredSites.length };
  }
}
