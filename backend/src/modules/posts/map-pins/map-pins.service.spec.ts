import { Test, TestingModule } from '@nestjs/testing';
import { MapPinsService } from './map-pins.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { FindMapPinsQueryDto } from './dto/find-map-pins-query.dto';

describe('MapPinsService', () => {
  let service: MapPinsService;
  let prisma: { sacredSite: { findMany: jest.Mock } };

  const mockSite = {
    id: 'a1b2c3d4-e5f6-4a1b-8c2d-1234567890ab',
    name: 'テスト聖地',
    prefecture: '東京都',
    latitude: 35.6812,
    longitude: 139.7671,
    createdBy: null,
  };
  const visibleSiteWhere = {
    OR: [{ createdBy: null }, { posts: { some: { deletedAt: null } } }],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MapPinsService,
        {
          provide: PrismaService,
          useValue: { sacredSite: { findMany: jest.fn() } },
        },
      ],
    }).compile();

    service = module.get(MapPinsService);
    prisma = module.get(PrismaService);
  });

  it('条件なしの場合、全件をピン形式に変換して返す', async () => {
    prisma.sacredSite.findMany.mockResolvedValue([mockSite]);

    const query = new FindMapPinsQueryDto();
    const result = await service.findAll(query);

    expect(prisma.sacredSite.findMany).toHaveBeenCalledWith({ where: visibleSiteWhere });
    expect(result).toEqual([
      {
        id: 'a1b2c3d4-e5f6-4a1b-8c2d-1234567890ab',
        name: 'テスト聖地',
        prefecture: '東京都',
        lat: 35.6812,
        lng: 139.7671,
        isSeed: true,
      },
    ]);
  });

  it('siteIdが指定された場合、idで絞り込む', async () => {
    prisma.sacredSite.findMany.mockResolvedValue([mockSite]);

    const query = new FindMapPinsQueryDto();
    query.siteId = mockSite.id;
    await service.findAll(query);

    expect(prisma.sacredSite.findMany).toHaveBeenCalledWith({
      where: { ...visibleSiteWhere, id: mockSite.id },
    });
  });

  it('neLat/neLng/swLat/swLngが4つとも揃った場合のみ、bounding boxで絞り込む', async () => {
    prisma.sacredSite.findMany.mockResolvedValue([mockSite]);

    const query = new FindMapPinsQueryDto();
    query.swLat = 35;
    query.swLng = 139;
    query.neLat = 36;
    query.neLng = 140;
    await service.findAll(query);

    expect(prisma.sacredSite.findMany).toHaveBeenCalledWith({
      where: {
        ...visibleSiteWhere,
        latitude: { gte: 35, lte: 36 },
        longitude: { gte: 139, lte: 140 },
      },
    });
  });

  it('bounding boxが一部だけ指定された場合、範囲での絞り込みは行わない', async () => {
    prisma.sacredSite.findMany.mockResolvedValue([mockSite]);

    const query = new FindMapPinsQueryDto();
    query.swLat = 35;
    query.neLat = 36;
    await service.findAll(query);

    expect(prisma.sacredSite.findMany).toHaveBeenCalledWith({ where: visibleSiteWhere });
  });

  it('該当する聖地が無い場合、空配列を返す', async () => {
    prisma.sacredSite.findMany.mockResolvedValue([]);

    const query = new FindMapPinsQueryDto();
    const result = await service.findAll(query);

    expect(result).toEqual([]);
  });

  it('created_byが設定されている場合、isSeedはfalseになる', async () => {
    prisma.sacredSite.findMany.mockResolvedValue([{ ...mockSite, createdBy: 'user-123' }]);

    const query = new FindMapPinsQueryDto();
    const result = await service.findAll(query);

    expect(result[0].isSeed).toBe(false);
  });

  it('投稿がないユーザー作成聖地を除外する条件で検索する', async () => {
    prisma.sacredSite.findMany.mockResolvedValue([]);

    await service.findAll(new FindMapPinsQueryDto());

    expect(prisma.sacredSite.findMany).toHaveBeenCalledWith({
      where: visibleSiteWhere,
    });
  });
});
