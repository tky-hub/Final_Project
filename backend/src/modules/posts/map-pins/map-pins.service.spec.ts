import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../../prisma/prisma.service';
import { FindMapPinsQueryDto } from './dto/find-map-pins-query.dto';
import { MapPinsService } from './map-pins.service';

describe('MapPinsService', () => {
  let service: MapPinsService;
  let prisma: {
    mountain: { findMany: jest.Mock };
    sacredSite: { findMany: jest.Mock };
  };

  const siteId = '30000000-0000-4000-8000-000000000001';
  const mockMountain = {
    id: '20000000-0000-4000-8000-000000000001',
    name: '高尾山',
    nameKana: 'たかおさん',
    prefecture: '東京都',
    elevation: 599,
    latitude: 35.625128,
    longitude: 139.243725,
    sacredSites: [{ id: siteId }],
    posts: [],
  };
  const visibleSiteWhere = {
    isPublished: true,
    OR: [{ createdBy: null }, { posts: { some: { deletedAt: null } } }],
  };
  const expectedInclude = {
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
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MapPinsService,
        {
          provide: PrismaService,
          useValue: {
            mountain: { findMany: jest.fn() },
            sacredSite: { findMany: jest.fn().mockResolvedValue([]) },
          },
        },
      ],
    }).compile();

    service = module.get(MapPinsService);
    prisma = module.get(PrismaService);
  });

  it('公開山を1座1ピンへ変換して関連聖地IDも返す', async () => {
    prisma.mountain.findMany.mockResolvedValue([mockMountain]);

    const result = await service.findAll(new FindMapPinsQueryDto());

    expect(prisma.mountain.findMany).toHaveBeenCalledWith({
      where: { isPublished: true },
      include: expectedInclude,
      orderBy: { nameKana: 'asc' },
    });
    expect(result).toEqual([
      {
        id: mockMountain.id,
        kind: 'mountain',
        mountainId: mockMountain.id,
        name: '高尾山',
        prefecture: '東京都',
        elevation: 599,
        lat: 35.625128,
        lng: 139.243725,
        siteId,
        siteIds: [siteId],
        thumbnailUrl: null,
        isSeed: true,
        authorId: null,
      },
    ]);
  });

  it('聖地がない山もピンとして返す', async () => {
    prisma.mountain.findMany.mockResolvedValue([{ ...mockMountain, sacredSites: [] }]);

    const [result] = await service.findAll(new FindMapPinsQueryDto());

    expect(result.siteId).toBeNull();
    expect(result.siteIds).toEqual([]);
  });

  it('山の最新の有効な投稿画像をサムネイルとして返す', async () => {
    prisma.mountain.findMany.mockResolvedValue([
      { ...mockMountain, posts: [{ photoUrl: '/uploads/mountains/takao.jpg' }] },
    ]);

    const [result] = await service.findAll(new FindMapPinsQueryDto());

    expect(result.thumbnailUrl).toBe('/uploads/mountains/takao.jpg');
  });

  it('山に有効な投稿画像がない場合はサムネイルをnullで返す', async () => {
    prisma.mountain.findMany.mockResolvedValue([{ ...mockMountain, posts: [] }]);

    const [result] = await service.findAll(new FindMapPinsQueryDto());

    expect(result.thumbnailUrl).toBeNull();
  });

  it('未削除投稿を持つユーザー作成聖地は山ピンに加えて返す', async () => {
    const userSite = {
      id: '40000000-0000-4000-8000-000000000001',
      mountainId: mockMountain.id,
      name: 'ユーザー投稿スポット',
      prefecture: '東京都',
      latitude: 35.63,
      longitude: 139.25,
      thumbnailUrl: '/uploads/photo.webp',
      createdBy: 'user-1',
    };
    prisma.mountain.findMany.mockResolvedValue([mockMountain]);
    prisma.sacredSite.findMany.mockResolvedValue([userSite]);

    const result = await service.findAll(new FindMapPinsQueryDto());

    expect(result).toHaveLength(2);
    expect(result[1]).toEqual({
      id: userSite.id,
      kind: 'sacred-site',
      mountainId: mockMountain.id,
      name: 'ユーザー投稿スポット',
      prefecture: '東京都',
      elevation: null,
      lat: 35.63,
      lng: 139.25,
      siteId: userSite.id,
      siteIds: [userSite.id],
      thumbnailUrl: '/uploads/photo.webp',
      isSeed: false,
      authorId: 'user-1',
    });
    expect(prisma.sacredSite.findMany).toHaveBeenCalledWith({
      where: {
        isPublished: true,
        createdBy: { not: null },
        posts: { some: { deletedAt: null } },
      },
      orderBy: { createdAt: 'asc' },
    });
  });

  it('siteId指定時はその公開聖地に関連する山へ絞り込む', async () => {
    prisma.mountain.findMany.mockResolvedValue([mockMountain]);
    const query = new FindMapPinsQueryDto();
    query.siteId = siteId;

    await service.findAll(query);

    const siteWhere = { ...visibleSiteWhere, id: siteId };
    expect(prisma.mountain.findMany).toHaveBeenCalledWith({
      where: { isPublished: true, sacredSites: { some: siteWhere } },
      include: {
        sacredSites: {
          where: siteWhere,
          orderBy: { id: 'asc' },
          select: { id: true },
        },
        posts: expectedInclude.posts,
      },
      orderBy: { nameKana: 'asc' },
    });
  });

  it('bounding boxが4項目揃った場合は山の座標で絞り込む', async () => {
    prisma.mountain.findMany.mockResolvedValue([mockMountain]);
    const query = new FindMapPinsQueryDto();
    query.swLat = 35;
    query.swLng = 139;
    query.neLat = 36;
    query.neLng = 140;

    await service.findAll(query);

    expect(prisma.mountain.findMany).toHaveBeenCalledWith({
      where: {
        isPublished: true,
        latitude: { gte: 35, lte: 36 },
        longitude: { gte: 139, lte: 140 },
      },
      include: expectedInclude,
      orderBy: { nameKana: 'asc' },
    });
  });

  it('bounding boxが一部だけの場合は範囲で絞り込まない', async () => {
    prisma.mountain.findMany.mockResolvedValue([mockMountain]);
    const query = new FindMapPinsQueryDto();
    query.swLat = 35;
    query.neLat = 36;

    await service.findAll(query);

    expect(prisma.mountain.findMany).toHaveBeenCalledWith({
      where: { isPublished: true },
      include: expectedInclude,
      orderBy: { nameKana: 'asc' },
    });
  });

  it('静岡を正式名へ正規化し、山名・都道府県・関連聖地を同じ検索結果へ含める', async () => {
    prisma.mountain.findMany.mockResolvedValue([
      {
        ...mockMountain,
        id: 'mountain-fuji',
        name: '富士山',
        prefecture: '山梨県 静岡県',
        elevation: 3776,
        sacredSites: [],
      },
    ]);
    const query = new FindMapPinsQueryDto();
    query.keyword = '静岡';

    const result = await service.findAll(query);

    const findManyCalls = prisma.mountain.findMany.mock.calls as unknown as Array<
      [{ where: { isPublished: boolean; AND: Array<{ OR: unknown[] }> } }]
    >;
    const findManyCall = findManyCalls[0][0];
    expect(findManyCall.where.isPublished).toBe(true);
    expect(findManyCall.where.AND[0].OR).toEqual(
      expect.arrayContaining([
        { name: { contains: '静岡県', mode: 'insensitive' } },
        { prefecture: { contains: '静岡県', mode: 'insensitive' } },
      ]),
    );
    expect(result[0]).toMatchObject({
      id: 'mountain-fuji',
      name: '富士山',
      prefecture: '山梨県 静岡県',
    });
  });

  it('118座を渡された場合は重複なく118ピン返す', async () => {
    const mountains = Array.from({ length: 118 }, (_, index) => ({
      ...mockMountain,
      id: `mountain-${index + 1}`,
      name: `山${index + 1}`,
      sacredSites: [],
    }));
    prisma.mountain.findMany.mockResolvedValue(mountains);

    const result = await service.findAll(new FindMapPinsQueryDto());

    expect(result).toHaveLength(118);
    expect(new Set(result.map((pin) => pin.id)).size).toBe(118);
  });
});
