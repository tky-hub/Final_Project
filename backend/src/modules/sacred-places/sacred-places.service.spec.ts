import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '../../generated/prisma/client';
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
    expect(prisma.sacredSite.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isPublished: true } }),
    );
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
        where: { isPublished: true, categoryId: 'c1' },
      }),
    );
  });

  it('④keywordを指定した場合、聖地・都道府県・山・作品情報を部分一致で検索する', async () => {
    prisma.sacredSite.findMany.mockResolvedValue([]);

    await service.findAll({ keyword: '神社' });

    const [findManyArgs] = prisma.sacredSite.findMany.mock.calls[0] as [
      Prisma.SacredSiteFindManyArgs,
    ];
    expect(findManyArgs.where).toEqual({
      isPublished: true,
      OR: [
        { name: { contains: '神社', mode: 'insensitive' } },
        { description: { contains: '神社', mode: 'insensitive' } },
        { prefecture: { contains: '神社', mode: 'insensitive' } },
        { annictWorkId: { contains: '神社', mode: 'insensitive' } },
        { mountain: { is: { name: { contains: '神社', mode: 'insensitive' } } } },
        { category: { is: { name: { contains: '神社', mode: 'insensitive' } } } },
        {
          references: {
            some: {
              OR: [
                { title: { contains: '神社', mode: 'insensitive' } },
                { note: { contains: '神社', mode: 'insensitive' } },
              ],
            },
          },
        },
      ],
    });
  });

  it('⑤findOne：存在するidを渡すと、正しい形式でデータを返す', async () => {
    prisma.sacredSite.findUnique.mockResolvedValue({
      id: '1',
      name: '聖地A',
      prefecture: '京都府',
      thumbnailUrl: 'https://example.com/photo.jpg',
      description: '由来の説明文',
      mountainId: 'mountain1',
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
      mountainId: 'mountain1',
      latestPost: { id: 'post1', publishedAt: new Date('2026-01-01') },
      isSeed: true,
    });
  });

  it('⑥findOne：存在しないidを渡すと、nullを返す', async () => {
    prisma.sacredSite.findUnique.mockResolvedValue(null);

    const result = await service.findOne('not-exist');

    expect(result).toBeNull();
  });

  it('⑦findDetail：公開詳細契約に山・装備・未削除投稿をマッピングする', async () => {
    prisma.sacredSite.findUnique.mockResolvedValue({
      id: '1',
      name: '聖地A',
      prefecture: '東京都',
      description: '由来の説明文',
      thumbnailUrl: 'https://example.com/place.jpg',
      annictWorkId: '12345',
      category: { id: 'category1', name: 'アニメ', sortOrder: 10 },
      mountain: {
        id: 'mountain1',
        name: '高尾山',
        elevation: 599,
        difficulty: 'beginner',
        recommendedSeason: '春・秋',
        mountainEquipment: [{ requiredLevel: '必須', equipment: { name: '登山靴' } }],
      },
      posts: [
        {
          id: 'post1',
          userId: 'user1',
          photoUrl: 'https://example.com/post.jpg',
          caption: 'よい景色でした',
          postedAt: new Date('2026-01-01'),
          user: { name: 'User One', profile: { nickname: '登山好き' } },
        },
      ],
    });

    const result = await service.findDetail('1');

    expect(result).toEqual({
      id: '1',
      name: '聖地A',
      prefecture: '東京都',
      description: '由来の説明文',
      photoUrl: 'https://example.com/place.jpg',
      category: { id: 'category1', name: 'アニメ', sortOrder: 10 },
      annictWorkId: '12345',
      mountain: {
        id: 'mountain1',
        name: '高尾山',
        elevation: 599,
        difficulty: 'beginner',
        recommendedSeason: '春・秋',
      },
      packingList: [{ equipmentName: '登山靴', requiredLevel: '必須' }],
      posts: [
        {
          id: 'post1',
          userId: 'user1',
          nickname: '登山好き',
          photoUrl: 'https://example.com/post.jpg',
          caption: 'よい景色でした',
          publishedAt: new Date('2026-01-01'),
        },
      ],
    });

    const [findUniqueArgs] = prisma.sacredSite.findUnique.mock.calls[0] as [
      Prisma.SacredSiteFindUniqueArgs,
    ];
    expect(findUniqueArgs.select).toMatchObject({
      posts: { where: { deletedAt: null } },
    });
  });

  it('⑧findDetail：山がない聖地ではmountainがnull、packingListが空配列になる', async () => {
    prisma.sacredSite.findUnique.mockResolvedValue({
      id: '2',
      name: '聖地B（山を伴わない）',
      prefecture: '東京都',
      description: '由来の説明文',
      thumbnailUrl: null,
      annictWorkId: null,
      category: { id: 'category1', name: 'その他', sortOrder: 10 },
      mountain: null,
      posts: [],
    });

    const result = await service.findDetail('2');

    expect(result?.mountain).toBeNull();
    expect(result?.packingList).toEqual([]);
  });
});
