import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { AppException } from '../../common/exceptions/app-exception';
import { PrismaService } from '../../prisma/prisma.service';
import { AdminPlacesQueryDto } from './dto/admin-places-query.dto';
import { CreateMountainDto, UpdateMountainDto } from './dto/mountain-write.dto';
import { CreateSacredPlaceDto, UpdateSacredPlaceDto } from './dto/sacred-place-write.dto';

const mountainSelect = {
  id: true,
  name: true,
  nameKana: true,
  prefecture: true,
  elevation: true,
  difficulty: true,
  recommendedSeason: true,
  latitude: true,
  longitude: true,
  aliases: true,
  sourceUrl: true,
  verifiedAt: true,
  isPublished: true,
  createdAt: true,
  updatedAt: true,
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
  _count: { select: { sacredSites: true } },
} satisfies Prisma.MountainSelect;

const sacredPlaceSelect = {
  id: true,
  name: true,
  nameKana: true,
  aliases: true,
  prefecture: true,
  categoryId: true,
  mountainId: true,
  description: true,
  annictWorkId: true,
  sacredSiteType: true,
  workTitle: true,
  latitude: true,
  longitude: true,
  sourceUrl: true,
  verifiedAt: true,
  isPublished: true,
  thumbnailUrl: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, name: true } },
  mountain: { select: { id: true, name: true } },
} satisfies Prisma.SacredSiteSelect;

type MountainRecord = Prisma.MountainGetPayload<{
  select: typeof mountainSelect;
}>;
type SacredPlaceRecord = Prisma.SacredSiteGetPayload<{
  select: typeof sacredPlaceSelect;
}>;

export interface DuplicateCandidate {
  id: string;
  name: string;
  prefecture: string;
  latitude: number;
  longitude: number;
}

@Injectable()
export class AdminPlacesService {
  private static readonly COORDINATE_DUPLICATE_TOLERANCE = 0.001;

  constructor(private readonly prisma: PrismaService) {}

  async findAllMountains(query: AdminPlacesQueryDto) {
    const mountains = await this.prisma.mountain.findMany({
      where: query.keyword
        ? {
            OR: [
              { name: { contains: query.keyword, mode: 'insensitive' } },
              { nameKana: { contains: query.keyword, mode: 'insensitive' } },
              { prefecture: { contains: query.keyword, mode: 'insensitive' } },
            ],
          }
        : undefined,
      select: mountainSelect,
      orderBy: [{ prefecture: 'asc' }, { nameKana: 'asc' }],
    });

    return mountains.map((mountain) => this.mapMountain(mountain));
  }

  async findOneMountain(id: string) {
    const mountain = await this.prisma.mountain.findUnique({
      where: { id },
      select: mountainSelect,
    });
    if (!mountain) {
      throw AppException.notFound('山が見つかりません');
    }

    return this.mapMountain(mountain);
  }

  async createMountain(dto: CreateMountainDto) {
    const duplicateCandidates = await this.findDuplicateMountains(dto);
    const { searchAttributes, featureTags, ...mountainData } = dto;

    const mountain = await this.prisma.$transaction(async (tx) => {
      const created = await tx.mountain.create({
        data: {
          ...mountainData,
          aliases: mountainData.aliases ?? [],
          isPublished: mountainData.isPublished ?? true,
          sourceUrl: searchAttributes.sourceUrl,
          verifiedAt: new Date(searchAttributes.verifiedAt),
          difficulty: mountainData.difficulty ?? null,
          recommendedSeason: mountainData.recommendedSeason ?? null,
        },
        select: { id: true },
      });

      await tx.mountainSearchAttributes.create({
        data: {
          mountainId: created.id,
          ...searchAttributes,
          publicTransportNotes: searchAttributes.publicTransportNotes ?? null,
          verifiedAt: new Date(searchAttributes.verifiedAt),
        },
      });

      for (const tag of featureTags) {
        await tx.mountainTag.create({
          data: {
            mountainId: created.id,
            ...tag,
            verifiedAt: new Date(tag.verifiedAt),
          },
        });
      }

      return tx.mountain.findUniqueOrThrow({
        where: { id: created.id },
        select: mountainSelect,
      });
    });

    return this.withDuplicateWarning(this.mapMountain(mountain), duplicateCandidates);
  }

  async updateMountain(id: string, dto: UpdateMountainDto) {
    const existing = await this.prisma.mountain.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        prefecture: true,
        latitude: true,
        longitude: true,
      },
    });
    if (!existing) {
      throw AppException.notFound('山が見つかりません');
    }

    const duplicateCandidates = await this.findDuplicateMountains(
      {
        name: dto.name ?? existing.name,
        prefecture: dto.prefecture ?? existing.prefecture,
        latitude: dto.latitude ?? Number(existing.latitude),
        longitude: dto.longitude ?? Number(existing.longitude),
      },
      id,
    );
    const { searchAttributes, featureTags } = dto;
    const tagCodes = featureTags.map((tag) => tag.tagCode);
    const mountain = await this.prisma.$transaction(async (tx) => {
      await tx.mountain.update({
        where: { id },
        data: this.toMountainUpdateData(dto),
      });

      await tx.mountainSearchAttributes.upsert({
        where: { mountainId: id },
        create: {
          mountainId: id,
          ...searchAttributes,
          publicTransportNotes: searchAttributes.publicTransportNotes ?? null,
          verifiedAt: new Date(searchAttributes.verifiedAt),
        },
        update: {
          ...searchAttributes,
          publicTransportNotes: searchAttributes.publicTransportNotes ?? null,
          verifiedAt: new Date(searchAttributes.verifiedAt),
        },
      });

      await tx.mountainTag.deleteMany({
        where:
          tagCodes.length === 0
            ? { mountainId: id }
            : { mountainId: id, tagCode: { notIn: tagCodes } },
      });
      for (const tag of featureTags) {
        const data = {
          sourceUrl: tag.sourceUrl,
          verifiedAt: new Date(tag.verifiedAt),
        };
        await tx.mountainTag.upsert({
          where: {
            mountainId_tagCode: { mountainId: id, tagCode: tag.tagCode },
          },
          create: { mountainId: id, tagCode: tag.tagCode, ...data },
          update: data,
        });
      }

      return tx.mountain.findUniqueOrThrow({
        where: { id },
        select: mountainSelect,
      });
    });

    return this.withDuplicateWarning(this.mapMountain(mountain), duplicateCandidates);
  }

  async findAllSacredPlaces(query: AdminPlacesQueryDto) {
    const sacredPlaces = await this.prisma.sacredSite.findMany({
      where: query.keyword
        ? {
            OR: [
              { name: { contains: query.keyword, mode: 'insensitive' } },
              { prefecture: { contains: query.keyword, mode: 'insensitive' } },
            ],
          }
        : undefined,
      select: sacredPlaceSelect,
      orderBy: [{ prefecture: 'asc' }, { name: 'asc' }],
    });

    return sacredPlaces.map((sacredPlace) => this.mapSacredPlace(sacredPlace));
  }

  async findOneSacredPlace(id: string) {
    const sacredPlace = await this.prisma.sacredSite.findUnique({
      where: { id },
      select: sacredPlaceSelect,
    });
    if (!sacredPlace) {
      throw AppException.notFound('聖地が見つかりません');
    }

    return this.mapSacredPlace(sacredPlace);
  }

  async createSacredPlace(dto: CreateSacredPlaceDto) {
    await this.assertSacredPlaceForeignKeys(dto.categoryId, dto.mountainId);
    const duplicateCandidates = await this.findDuplicateSacredPlaces(dto);
    const sacredPlace = await this.prisma.sacredSite.create({
      data: this.toSacredPlaceData(dto),
      select: sacredPlaceSelect,
    });

    return this.withDuplicateWarning(this.mapSacredPlace(sacredPlace), duplicateCandidates);
  }

  async updateSacredPlace(id: string, dto: UpdateSacredPlaceDto) {
    const existing = await this.prisma.sacredSite.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        prefecture: true,
        latitude: true,
        longitude: true,
      },
    });
    if (!existing) {
      throw AppException.notFound('聖地が見つかりません');
    }

    await this.assertSacredPlaceForeignKeys(dto.categoryId, dto.mountainId);
    const duplicateCandidates = await this.findDuplicateSacredPlaces(
      {
        name: dto.name ?? existing.name,
        prefecture: dto.prefecture ?? existing.prefecture,
        latitude: dto.latitude ?? Number(existing.latitude),
        longitude: dto.longitude ?? Number(existing.longitude),
      },
      id,
    );
    const sacredPlace = await this.prisma.sacredSite.update({
      where: { id },
      data: this.toSacredPlaceUpdateData(dto),
      select: sacredPlaceSelect,
    });

    return this.withDuplicateWarning(this.mapSacredPlace(sacredPlace), duplicateCandidates);
  }

  private async assertSacredPlaceForeignKeys(categoryId?: string, mountainId?: string | null) {
    const [category, mountain] = await Promise.all([
      categoryId === undefined
        ? Promise.resolve(undefined)
        : this.prisma.category.findUnique({
            where: { id: categoryId },
            select: { id: true },
          }),
      mountainId
        ? this.prisma.mountain.findUnique({
            where: { id: mountainId },
            select: { id: true },
          })
        : Promise.resolve(undefined),
    ]);

    if (categoryId !== undefined && !category) {
      throw AppException.notFound('カテゴリが見つかりません');
    }
    if (mountainId !== undefined && mountainId !== null && !mountain) {
      throw AppException.notFound('関連する山が見つかりません');
    }
  }

  private async findDuplicateMountains(
    dto: Pick<CreateMountainDto, 'name' | 'prefecture' | 'latitude' | 'longitude'>,
    excludeId?: string,
  ): Promise<DuplicateCandidate[]> {
    const candidates = await this.prisma.mountain.findMany({
      where: this.duplicateWhere(dto, excludeId),
      select: {
        id: true,
        name: true,
        prefecture: true,
        latitude: true,
        longitude: true,
      },
      take: 10,
    });
    return this.mapDuplicateCandidates(candidates);
  }

  private async findDuplicateSacredPlaces(
    dto: Pick<CreateSacredPlaceDto, 'name' | 'prefecture' | 'latitude' | 'longitude'>,
    excludeId?: string,
  ): Promise<DuplicateCandidate[]> {
    const candidates = await this.prisma.sacredSite.findMany({
      where: this.duplicateWhere(dto, excludeId),
      select: {
        id: true,
        name: true,
        prefecture: true,
        latitude: true,
        longitude: true,
      },
      take: 10,
    });
    return this.mapDuplicateCandidates(candidates);
  }

  private duplicateWhere(
    dto: {
      name: string;
      prefecture: string;
      latitude: number;
      longitude: number;
    },
    excludeId?: string,
  ) {
    const tolerance = AdminPlacesService.COORDINATE_DUPLICATE_TOLERANCE;
    return {
      ...(excludeId ? { id: { not: excludeId } } : {}),
      prefecture: dto.prefecture,
      OR: [
        { name: { equals: dto.name, mode: 'insensitive' as const } },
        {
          latitude: {
            gte: dto.latitude - tolerance,
            lte: dto.latitude + tolerance,
          },
          longitude: {
            gte: dto.longitude - tolerance,
            lte: dto.longitude + tolerance,
          },
        },
      ],
    };
  }

  private mapDuplicateCandidates(
    candidates: Array<{
      id: string;
      name: string;
      prefecture: string;
      latitude: unknown;
      longitude: unknown;
    }>,
  ): DuplicateCandidate[] {
    return candidates.map((candidate) => ({
      ...candidate,
      latitude: Number(candidate.latitude),
      longitude: Number(candidate.longitude),
    }));
  }

  private toSacredPlaceData(dto: CreateSacredPlaceDto) {
    return {
      name: dto.name,
      nameKana: dto.nameKana ?? null,
      aliases: dto.aliases ?? [],
      prefecture: dto.prefecture,
      categoryId: dto.categoryId,
      mountainId: dto.mountainId ?? null,
      description: dto.description ?? null,
      annictWorkId: dto.annictWorkId ?? null,
      sacredSiteType: dto.sacredSiteType ?? null,
      workTitle: dto.workTitle ?? null,
      latitude: dto.latitude,
      longitude: dto.longitude,
      sourceUrl: dto.sourceUrl ?? null,
      verifiedAt: dto.verifiedAt ? new Date(dto.verifiedAt) : null,
      isPublished: dto.isPublished ?? true,
      thumbnailUrl: dto.thumbnailUrl ?? null,
    };
  }

  private toMountainUpdateData(dto: UpdateMountainDto) {
    return {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.nameKana !== undefined ? { nameKana: dto.nameKana } : {}),
      ...(dto.prefecture !== undefined ? { prefecture: dto.prefecture } : {}),
      ...(dto.elevation !== undefined ? { elevation: dto.elevation } : {}),
      ...(dto.difficulty !== undefined ? { difficulty: dto.difficulty } : {}),
      ...(dto.recommendedSeason !== undefined ? { recommendedSeason: dto.recommendedSeason } : {}),
      ...(dto.latitude !== undefined ? { latitude: dto.latitude } : {}),
      ...(dto.longitude !== undefined ? { longitude: dto.longitude } : {}),
      ...(dto.aliases !== undefined ? { aliases: dto.aliases } : {}),
      ...(dto.isPublished !== undefined ? { isPublished: dto.isPublished } : {}),
      sourceUrl: dto.searchAttributes.sourceUrl,
      verifiedAt: new Date(dto.searchAttributes.verifiedAt),
    };
  }

  private toSacredPlaceUpdateData(dto: UpdateSacredPlaceDto) {
    return {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.nameKana !== undefined ? { nameKana: dto.nameKana } : {}),
      ...(dto.aliases !== undefined ? { aliases: dto.aliases } : {}),
      ...(dto.prefecture !== undefined ? { prefecture: dto.prefecture } : {}),
      ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
      ...(dto.mountainId !== undefined ? { mountainId: dto.mountainId } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.annictWorkId !== undefined ? { annictWorkId: dto.annictWorkId } : {}),
      ...(dto.sacredSiteType !== undefined ? { sacredSiteType: dto.sacredSiteType } : {}),
      ...(dto.workTitle !== undefined ? { workTitle: dto.workTitle } : {}),
      ...(dto.latitude !== undefined ? { latitude: dto.latitude } : {}),
      ...(dto.longitude !== undefined ? { longitude: dto.longitude } : {}),
      ...(dto.sourceUrl !== undefined ? { sourceUrl: dto.sourceUrl } : {}),
      ...(dto.verifiedAt !== undefined
        ? { verifiedAt: dto.verifiedAt ? new Date(dto.verifiedAt) : null }
        : {}),
      ...(dto.isPublished !== undefined ? { isPublished: dto.isPublished } : {}),
      ...(dto.thumbnailUrl !== undefined ? { thumbnailUrl: dto.thumbnailUrl } : {}),
    };
  }

  private mapMountain(mountain: MountainRecord) {
    return {
      id: mountain.id,
      name: mountain.name,
      nameKana: mountain.nameKana,
      prefecture: mountain.prefecture,
      elevation: mountain.elevation,
      difficulty: mountain.difficulty,
      recommendedSeason: mountain.recommendedSeason,
      latitude: Number(mountain.latitude),
      longitude: Number(mountain.longitude),
      aliases: mountain.aliases,
      sourceUrl: mountain.sourceUrl,
      verifiedAt: mountain.verifiedAt?.toISOString() ?? null,
      isPublished: mountain.isPublished,
      searchAttributes: mountain.searchAttributes
        ? {
            ...mountain.searchAttributes,
            verifiedAt: mountain.searchAttributes.verifiedAt.toISOString(),
          }
        : null,
      featureTags: mountain.tags.map((tag) => ({
        ...tag,
        verifiedAt: tag.verifiedAt.toISOString(),
      })),
      sacredPlaceCount: mountain._count.sacredSites,
      createdAt: mountain.createdAt.toISOString(),
      updatedAt: mountain.updatedAt.toISOString(),
    };
  }

  private mapSacredPlace(sacredPlace: SacredPlaceRecord) {
    return {
      id: sacredPlace.id,
      name: sacredPlace.name,
      nameKana: sacredPlace.nameKana,
      aliases: sacredPlace.aliases,
      prefecture: sacredPlace.prefecture,
      categoryId: sacredPlace.categoryId,
      category: sacredPlace.category,
      mountainId: sacredPlace.mountainId,
      mountain: sacredPlace.mountain,
      description: sacredPlace.description,
      annictWorkId: sacredPlace.annictWorkId,
      sacredSiteType: sacredPlace.sacredSiteType,
      workTitle: sacredPlace.workTitle,
      latitude: Number(sacredPlace.latitude),
      longitude: Number(sacredPlace.longitude),
      sourceUrl: sacredPlace.sourceUrl,
      verifiedAt: sacredPlace.verifiedAt?.toISOString() ?? null,
      isPublished: sacredPlace.isPublished,
      thumbnailUrl: sacredPlace.thumbnailUrl,
      createdAt: sacredPlace.createdAt.toISOString(),
      updatedAt: sacredPlace.updatedAt.toISOString(),
    };
  }

  private withDuplicateWarning<T>(data: T, candidates: DuplicateCandidate[]) {
    return {
      data,
      warnings:
        candidates.length === 0
          ? []
          : [
              {
                code: 'POSSIBLE_DUPLICATE' as const,
                message: '名前または座標が近い登録済みデータがあります。',
                candidates,
              },
            ],
    };
  }
}
