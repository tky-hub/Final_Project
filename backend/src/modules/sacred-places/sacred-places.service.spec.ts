import { Test, TestingModule } from '@nestjs/testing';
import { SacredPlacesService } from './sacred-places.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('SacredPlacesService', () => {
  let service: SacredPlacesService;
  let prisma: { sacredSite: { findMany: jest.Mock; findUnique: jest.Mock } };

  beforeEach(async () => {
    // 本物のDBに繋がず、findManyだけ差し替えた「偽物」を用意する
    prisma = {
      sacredSite: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [SacredPlacesService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<SacredPlacesService>(SacredPlacesService);
  });

  it('①カテゴリ・キーワード未指定の場合、全件を返す', async () => {
    prisma.sacredSite.findMany.mockResolvedValue([
      {
        id: '1',
        name: '聖地A',
        prefecture: '京都府',
        latitude: 1,
        longitude: 1,
        thumbnailUrl: null,
        categoryId: 'c1',
        createdBy: null,
      },
      {
        id: '2',
        name: '聖地B',
        prefecture: '滋賀県',
        latitude: 2,
        longitude: 2,
        thumbnailUrl: null,
        categoryId: 'c2',
        createdBy: 'user1',
      },
    ]);

    const result = await service.findAll({});

    expect(result).toHaveLength(2);
    expect(prisma.sacredSite.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: {} }));
  });

  it('②isSeed: true（運営登録）を配列の先頭に並べる', async () => {
    prisma.sacredSite.findMany.mockResolvedValue([
      {
        id: '1',
        name: 'ユーザー投稿の聖地',
        prefecture: '京都府',
        latitude: 1,
        longitude: 1,
        thumbnailUrl: null,
        categoryId: 'c1',
        createdBy: 'user1',
      },
      {
        id: '2',
        name: '運営登録の聖地',
        prefecture: '滋賀県',
        latitude: 2,
        longitude: 2,
        thumbnailUrl: null,
        categoryId: 'c2',
        createdBy: null,
      },
    ]);

    const result = await service.findAll({});

    expect(result[0].id).toBe('2');
    expect(result[0].isSeed).toBe(true);
    expect(result[1].isSeed).toBe(false);
  });

  it('③categoryを指定した場合、categoryIdで絞り込む', async () => {
    prisma.sacredSite.findMany.mockResolvedValue([]);

    await service.findAll({ category: 'c1' });

    expect(prisma.sacredSite.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { categoryId: 'c1' },
      }),
    );
  });

  it('④keywordを指定した場合、name・descriptionの部分一致で絞り込む', async () => {
    prisma.sacredSite.findMany.mockResolvedValue([]);

    await service.findAll({ keyword: '神社' });

    expect(prisma.sacredSite.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { name: { contains: '神社', mode: 'insensitive' } },
            { description: { contains: '神社', mode: 'insensitive' } },
          ],
        },
      }),
    );
  });

  it('⑤findOne：存在するidを渡すと、正しい形式でデータを返す', async () => {
    prisma.sacredSite.findUnique.mockResolvedValue({
      id: '1',
      name: '聖地A',
      prefecture: '京都府',
      thumbnailUrl: 'https://example.com/photo.jpg',
      description: '由来の説明文',
      createdBy: null,
      posts: [{ id: 'post1', postedAt: new Date('2026-01-01') }],
    });

    const result = await service.findOne('1');

    expect(result).toEqual({
      id: '1',
      name: '聖地A',
      prefecture: '京都府',
      photoUrl: 'https://example.com/photo.jpg',
      description: '由来の説明文',
      latestPost: { id: 'post1', publishedAt: new Date('2026-01-01') },
      isSeed: true,
    });
  });

  it('⑥findOne：存在しないidを渡すと、nullを返す', async () => {
    prisma.sacredSite.findUnique.mockResolvedValue(null);

    const result = await service.findOne('not-exist');

    expect(result).toBeNull();
  });

  it('⑦findDetail：mountainがある聖地では、packingListにequipmentSummaryが入る', async () => {
    prisma.sacredSite.findUnique.mockResolvedValue({
      id: '1',
      name: '聖地A',
      description: '由来の説明文',
      mountain: { equipmentSummary: '登山靴・雨具が必要です' },
    });

    const result = await service.findDetail('1');

    expect(result?.packingList).toBe('登山靴・雨具が必要です');
  });

  it('⑧findDetail：mountainがない聖地（NULL）では、packingListがnullになる', async () => {
    prisma.sacredSite.findUnique.mockResolvedValue({
      id: '2',
      name: '聖地B（山を伴わない）',
      description: '由来の説明文',
      mountain: null,
    });

    const result = await service.findDetail('2');

    expect(result?.packingList).toBeNull();
  });
});
