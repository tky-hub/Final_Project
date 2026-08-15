import { AppException } from '../../common/exceptions/app-exception';
import { PrismaService } from '../../prisma/prisma.service';
import { AdminPlacesService } from './admin-places.service';
import { CreateMountainDto, UpdateMountainDto } from './dto/mountain-write.dto';
import { CreateSacredPlaceDto } from './dto/sacred-place-write.dto';

const createdAt = new Date('2026-08-01T00:00:00.000Z');
const verifiedAt = new Date('2026-08-10T00:00:00.000Z');

function mountainDto(): CreateMountainDto {
  return {
    name: '高尾山',
    nameKana: 'たかおさん',
    prefecture: '東京都',
    elevation: 599,
    difficulty: 'beginner',
    recommendedSeason: '春・秋',
    latitude: 35.6251,
    longitude: 139.2436,
    searchAttributes: {
      roundTripMinutes: 240,
      dayTripSuitable: true,
      publicTransportAccess: 'good',
      publicTransportNotes: '高尾山口駅から徒歩',
      sourceUrl: 'https://example.com/route',
      verifiedAt: verifiedAt.toISOString(),
    },
    featureTags: [
      {
        tagCode: 'scenic_view',
        sourceUrl: 'https://example.com/view',
        verifiedAt: verifiedAt.toISOString(),
      },
    ],
  };
}

function mountainRecord() {
  return {
    id: '20000000-0000-4000-8000-000000000001',
    name: '高尾山',
    nameKana: 'たかおさん',
    prefecture: '東京都',
    elevation: 599,
    difficulty: 'beginner',
    recommendedSeason: '春・秋',
    latitude: 35.6251,
    longitude: 139.2436,
    createdAt,
    updatedAt: createdAt,
    searchAttributes: {
      roundTripMinutes: 240,
      dayTripSuitable: true,
      publicTransportAccess: 'good',
      publicTransportNotes: '高尾山口駅から徒歩',
      sourceUrl: 'https://example.com/route',
      verifiedAt,
    },
    tags: [
      {
        tagCode: 'scenic_view',
        sourceUrl: 'https://example.com/view',
        verifiedAt,
      },
    ],
    _count: { sacredSites: 1 },
  };
}

function sacredPlaceRecord() {
  return {
    id: '40000000-0000-4000-8000-000000000001',
    name: '聖地',
    prefecture: '東京都',
    categoryId: '30000000-0000-4000-8000-000000000001',
    mountainId: mountainRecord().id,
    description: '紹介文',
    annictWorkId: null,
    latitude: 35.6,
    longitude: 139.2,
    thumbnailUrl: null,
    createdAt,
    updatedAt: createdAt,
    category: { id: '30000000-0000-4000-8000-000000000001', name: 'アニメ' },
    mountain: { id: mountainRecord().id, name: '高尾山' },
  };
}

describe('AdminPlacesService', () => {
  let service: AdminPlacesService;
  interface TransactionMock {
    mountain: {
      create: jest.Mock;
      update: jest.Mock;
      findUniqueOrThrow: jest.Mock;
    };
    mountainSearchAttributes: { create: jest.Mock; upsert: jest.Mock };
    mountainTag: {
      create: jest.Mock;
      deleteMany: jest.Mock;
      upsert: jest.Mock;
    };
  }

  interface PrismaMock {
    mountain: { findMany: jest.Mock; findUnique: jest.Mock };
    sacredSite: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
    category: { findUnique: jest.Mock };
    $transaction: jest.Mock;
  }

  let prisma: PrismaMock;
  let tx: TransactionMock;

  beforeEach(() => {
    tx = {
      mountain: {
        create: jest.fn(),
        update: jest.fn(),
        findUniqueOrThrow: jest.fn(),
      },
      mountainSearchAttributes: { create: jest.fn(), upsert: jest.fn() },
      mountainTag: {
        create: jest.fn(),
        deleteMany: jest.fn(),
        upsert: jest.fn(),
      },
    };
    prisma = {
      mountain: { findMany: jest.fn(), findUnique: jest.fn() },
      sacredSite: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      category: { findUnique: jest.fn() },
      $transaction: jest.fn((callback: (client: TransactionMock) => unknown) => callback(tx)),
    };
    service = new AdminPlacesService(prisma as unknown as PrismaService);
  });

  it('creates a mountain, attributes and tags in one transaction and returns duplicate warnings', async () => {
    prisma.mountain.findMany.mockResolvedValue([
      {
        id: 'duplicate-id',
        name: '高尾山',
        prefecture: '東京都',
        latitude: 35.625,
        longitude: 139.2435,
      },
    ]);
    tx.mountain.create.mockResolvedValue({ id: mountainRecord().id });
    tx.mountain.findUniqueOrThrow.mockResolvedValue(mountainRecord());

    const result = await service.createMountain(mountainDto());

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.mountainSearchAttributes.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          mountainId: mountainRecord().id,
          roundTripMinutes: 240,
          dayTripSuitable: true,
          publicTransportAccess: 'good',
          publicTransportNotes: '高尾山口駅から徒歩',
          sourceUrl: 'https://example.com/route',
          verifiedAt,
        },
      }),
    );
    expect(tx.mountainTag.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          mountainId: mountainRecord().id,
          tagCode: 'scenic_view',
          sourceUrl: 'https://example.com/view',
          verifiedAt,
        },
      }),
    );
    expect(result.warnings).toEqual([
      expect.objectContaining({
        code: 'POSSIBLE_DUPLICATE',
        candidates: [expect.objectContaining({ id: 'duplicate-id' })],
      }),
    ]);
  });

  it('updates mountain data and deletes tag rows that are no longer selected', async () => {
    prisma.mountain.findUnique.mockResolvedValue(mountainRecord());
    prisma.mountain.findMany.mockResolvedValue([]);
    tx.mountain.findUniqueOrThrow.mockResolvedValue(mountainRecord());
    const fullDto = mountainDto();
    const dto: UpdateMountainDto = {
      name: '高尾山（更新）',
      searchAttributes: fullDto.searchAttributes,
      featureTags: fullDto.featureTags,
    };

    await service.updateMountain(mountainRecord().id, dto);

    expect(tx.mountain.update).toHaveBeenCalledWith({
      where: { id: mountainRecord().id },
      data: {
        name: '高尾山（更新）',
        sourceUrl: 'https://example.com/route',
        verifiedAt: new Date('2026-08-10T00:00:00.000Z'),
      },
    });
    expect(tx.mountainSearchAttributes.upsert).toHaveBeenCalled();
    expect(tx.mountainTag.deleteMany).toHaveBeenCalledWith({
      where: {
        mountainId: mountainRecord().id,
        tagCode: { notIn: ['scenic_view'] },
      },
    });
    expect(tx.mountainTag.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          mountainId_tagCode: {
            mountainId: mountainRecord().id,
            tagCode: 'scenic_view',
          },
        },
      }),
    );
  });

  it('deletes all mountain tags when featureTags is empty', async () => {
    prisma.mountain.findUnique.mockResolvedValue(mountainRecord());
    prisma.mountain.findMany.mockResolvedValue([]);
    tx.mountain.findUniqueOrThrow.mockResolvedValue({
      ...mountainRecord(),
      tags: [],
    });
    const dto = mountainDto();
    dto.featureTags = [];

    await service.updateMountain(mountainRecord().id, dto);

    expect(tx.mountainTag.deleteMany).toHaveBeenCalledWith({
      where: { mountainId: mountainRecord().id },
    });
    expect(tx.mountainTag.upsert).not.toHaveBeenCalled();
  });

  it('rejects a sacred place when its category does not exist', async () => {
    prisma.category.findUnique.mockResolvedValue(null);
    const dto: CreateSacredPlaceDto = {
      name: '聖地',
      prefecture: '東京都',
      categoryId: '30000000-0000-4000-8000-000000000001',
      mountainId: null,
      latitude: 35.6,
      longitude: 139.2,
    };

    await expect(service.createSacredPlace(dto)).rejects.toBeInstanceOf(AppException);
    expect(prisma.sacredSite.create).not.toHaveBeenCalled();
  });

  it('updates only supplied sacred-place fields and treats null as an explicit clear', async () => {
    prisma.sacredSite.findUnique.mockResolvedValue(sacredPlaceRecord());
    prisma.sacredSite.findMany.mockResolvedValue([]);
    prisma.sacredSite.update.mockResolvedValue({
      ...sacredPlaceRecord(),
      mountainId: null,
      mountain: null,
      description: null,
    });

    await service.updateSacredPlace(sacredPlaceRecord().id, {
      mountainId: null,
      description: null,
    });

    expect(prisma.category.findUnique).not.toHaveBeenCalled();
    expect(prisma.mountain.findUnique).not.toHaveBeenCalled();
    expect(prisma.sacredSite.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: sacredPlaceRecord().id },
        data: { mountainId: null, description: null },
      }),
    );
  });

  it('rejects updates for a mountain that does not exist', async () => {
    prisma.mountain.findUnique.mockResolvedValue(null);
    prisma.mountain.findMany.mockResolvedValue([]);

    await expect(service.updateMountain(mountainRecord().id, mountainDto())).rejects.toMatchObject({
      status: 404,
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
