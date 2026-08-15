import type { PrismaService } from '../../prisma/prisma.service';
import { FindMemoriesQueryDto } from './dto/find-memories-query.dto';
import { MemoriesService } from './memories.service';

describe('MemoriesService', () => {
  const postFindMany = jest.fn();
  const postCount = jest.fn();
  const postAggregate = jest.fn();
  const prismaTransaction = jest.fn((operations: Promise<unknown>[]) => Promise.all(operations));
  const prisma = {
    post: {
      findMany: postFindMany,
      count: postCount,
      aggregate: postAggregate,
    },
    $transaction: prismaTransaction,
  } as unknown as PrismaService;
  const service = new MemoriesService(prisma);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('本人の未削除投稿を年月で絞り込み、指定順・ページ指定でカード化する', async () => {
    const query = Object.assign(new FindMemoriesQueryDto(), {
      yearMonth: '2026-08',
      sort: 'asc' as const,
      page: 2,
      limit: 1,
    });
    postFindMany.mockResolvedValue([
      {
        id: 'post-id',
        photoUrl: '/memory.jpg',
        caption: '山頂からの景色',
        postedAt: new Date('2026-08-10T03:00:00.000Z'),
        site: {
          id: 'site-id',
          name: '山頂展望台',
          prefecture: '三重県',
          mountain: { id: 'mountain-id', name: '御在所岳' },
        },
      },
    ]);
    postCount.mockResolvedValue(2);

    await expect(service.findAll('session-user-id', query)).resolves.toEqual({
      items: [
        {
          postId: 'post-id',
          photoUrl: '/memory.jpg',
          caption: '山頂からの景色',
          recordedAt: '2026-08-10T03:00:00.000Z',
          placeType: 'sacred_site',
          site: { id: 'site-id', name: '山頂展望台', prefecture: '三重県' },
          mountain: { id: 'mountain-id', name: '御在所岳' },
        },
      ],
      page: 2,
      limit: 1,
      totalCount: 2,
      hasNext: false,
    });

    expect(postFindMany).toHaveBeenCalledWith({
      where: {
        userId: 'session-user-id',
        deletedAt: null,
        postedAt: {
          gte: new Date('2026-08-01T00:00:00.000Z'),
          lt: new Date('2026-09-01T00:00:00.000Z'),
        },
      },
      select: {
        id: true,
        photoUrl: true,
        caption: true,
        postedAt: true,
        site: {
          select: {
            id: true,
            name: true,
            prefecture: true,
            mountain: { select: { id: true, name: true } },
          },
        },
        mountain: { select: { id: true, name: true, prefecture: true } },
      },
      orderBy: [{ postedAt: 'asc' }, { id: 'asc' }],
      skip: 1,
      take: 1,
    });
    expect(postCount).toHaveBeenCalledWith({
      where: {
        userId: 'session-user-id',
        deletedAt: null,
        postedAt: {
          gte: new Date('2026-08-01T00:00:00.000Z'),
          lt: new Date('2026-09-01T00:00:00.000Z'),
        },
      },
    });
  });

  it('山に紐づかない聖地の投稿ではmountainをnullで返す', async () => {
    postFindMany.mockResolvedValue([
      {
        id: 'post-id',
        photoUrl: null,
        caption: null,
        postedAt: new Date('2026-08-10T03:00:00.000Z'),
        site: {
          id: 'site-id',
          name: '街中の聖地',
          prefecture: '東京都',
          mountain: null,
        },
      },
    ]);
    postCount.mockResolvedValue(1);

    const response = await service.findAll('session-user-id', new FindMemoriesQueryDto());
    expect(response.items[0].mountain).toBeNull();
  });

  it('未削除投稿だけから山・聖地・都道府県を重複なしで集計する', async () => {
    postFindMany.mockResolvedValue([
      { site: { id: 'site-1', prefecture: '三重県', mountainId: 'mountain-1' } },
      { site: { id: 'site-2', prefecture: '三重県', mountainId: 'mountain-1' } },
      { site: { id: 'site-3', prefecture: '東京都', mountainId: null } },
    ]);
    postAggregate.mockResolvedValue({
      _count: { _all: 5 },
      _max: { postedAt: new Date('2026-08-12T09:00:00.000Z') },
    });

    await expect(service.getSummary('session-user-id')).resolves.toEqual({
      recordCount: 5,
      mountainCount: 1,
      siteCount: 3,
      prefectureCount: 2,
      lastRecordedAt: '2026-08-12T09:00:00.000Z',
    });
    expect(postFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'session-user-id', deletedAt: null },
        distinct: ['siteId', 'mountainId'],
      }),
    );
    expect(postAggregate).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'session-user-id', deletedAt: null } }),
    );
  });

  it('記録がない場合は件数0・最終記録日nullを返す', async () => {
    postFindMany.mockResolvedValue([]);
    postAggregate.mockResolvedValue({ _count: { _all: 0 }, _max: { postedAt: null } });

    await expect(service.getSummary('session-user-id')).resolves.toEqual({
      recordCount: 0,
      mountainCount: 0,
      siteCount: 0,
      prefectureCount: 0,
      lastRecordedAt: null,
    });
  });
});
