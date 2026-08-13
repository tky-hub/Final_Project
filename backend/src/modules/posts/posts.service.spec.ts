import { Test, TestingModule } from '@nestjs/testing';
import { PostsService } from './posts.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AppException } from '../../common/exceptions/app-exception';
import { Prisma } from '../../generated/prisma/client';

describe('PostsService', () => {
  let service: PostsService;
  let transaction: {
    category: { upsert: jest.Mock };
    sacredSite: { findMany: jest.Mock; create: jest.Mock };
    post: { create: jest.Mock };
  };
  let prisma: {
    sacredSite: { findUnique: jest.Mock };
    post: {
      create: jest.Mock;
      findMany: jest.Mock;
      count: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  beforeEach(async () => {
    transaction = {
      category: { upsert: jest.fn() },
      sacredSite: { findMany: jest.fn(), create: jest.fn() },
      post: { create: jest.fn() },
    };
    prisma = {
      sacredSite: { findUnique: jest.fn() },
      post: {
        create: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      $transaction: jest.fn((callback: (tx: typeof transaction) => unknown) =>
        callback(transaction),
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [PostsService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<PostsService>(PostsService);
  });

  describe('create', () => {
    it('聖地が存在する場合、投稿を作成して結果を返す', async () => {
      prisma.sacredSite.findUnique.mockResolvedValue({ id: 'site-1' });
      prisma.post.create.mockResolvedValue({ id: 'post-1', siteId: 'site-1' });

      const result = await service.create('user-1', {
        siteId: 'site-1',
        photoUrl: 'https://example.com/a.jpg',
        caption: 'テスト',
      });

      expect(result).toEqual({ postId: 'post-1', siteId: 'site-1' });
    });

    it('聖地が存在しない場合、404を投げる', async () => {
      prisma.sacredSite.findUnique.mockResolvedValue(null);

      await expect(
        service.create('user-1', { siteId: 'not-exist', photoUrl: 'x', caption: undefined }),
      ).rejects.toThrow(AppException);
    });

    it('未登録候補の近接範囲に既存聖地がある場合、その聖地を再利用する', async () => {
      transaction.sacredSite.findMany.mockResolvedValue([
        { id: 'nearby-site', latitude: '35.1002', longitude: '139.1002' },
      ]);
      transaction.post.create.mockResolvedValue({ id: 'post-2', siteId: 'nearby-site' });

      const result = await service.create('user-1', {
        location: {
          prefecture: '東京都',
          normalizedName: '新しい聖地',
          formattedAddress: '東京都A市',
          lat: 35.1,
          lng: 139.1,
        },
        photoUrl: 'https://example.com/new.jpg',
      });

      expect(result).toEqual({ postId: 'post-2', siteId: 'nearby-site' });
      expect(transaction.sacredSite.create).not.toHaveBeenCalled();
      expect(transaction.category.upsert).not.toHaveBeenCalled();
      expect(transaction.post.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ siteId: 'nearby-site', userId: 'user-1' }) as object,
      });
    });

    it('近接する聖地がない場合、createdBy付きの聖地と投稿を同一トランザクションで作成する', async () => {
      transaction.sacredSite.findMany.mockResolvedValue([]);
      transaction.category.upsert.mockResolvedValue({});
      transaction.sacredSite.create.mockResolvedValue({ id: 'created-site' });
      transaction.post.create.mockResolvedValue({ id: 'post-3', siteId: 'created-site' });

      const result = await service.create('user-1', {
        location: {
          prefecture: '東京都',
          normalizedName: '新しい聖地',
          formattedAddress: '東京都A市 新しい聖地',
          lat: 35.5,
          lng: 139.5,
        },
        photoUrl: 'https://example.com/new.jpg',
        caption: '初訪問',
      });

      expect(result).toEqual({ postId: 'post-3', siteId: 'created-site' });
      expect(transaction.sacredSite.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: '新しい聖地',
          prefecture: '東京都',
          latitude: 35.5,
          longitude: 139.5,
          createdBy: 'user-1',
          thumbnailUrl: 'https://example.com/new.jpg',
        }) as object,
        select: { id: true },
      });
      expect(transaction.post.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ siteId: 'created-site', userId: 'user-1' }) as object,
      });
    });

    it('siteIdとlocationの両方またはどちらもない場合は400を返す', async () => {
      await expect(
        service.create('user-1', { photoUrl: 'https://example.com/new.jpg' }),
      ).rejects.toMatchObject({ status: 400 });
      await expect(
        service.create('user-1', {
          siteId: 'site-1',
          location: {
            prefecture: '東京都',
            normalizedName: '聖地',
            formattedAddress: '東京都A市',
            lat: 35,
            lng: 139,
          },
          photoUrl: 'https://example.com/new.jpg',
        }),
      ).rejects.toMatchObject({ status: 400 });
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('Serializable競合時は再試行し、再検索した近接聖地を利用する', async () => {
      const conflict = new Prisma.PrismaClientKnownRequestError('transaction conflict', {
        code: 'P2034',
        clientVersion: 'test',
      });
      prisma.$transaction
        .mockRejectedValueOnce(conflict)
        .mockImplementationOnce((callback: (tx: typeof transaction) => unknown) =>
          callback(transaction),
        );
      transaction.sacredSite.findMany.mockResolvedValue([
        { id: 'concurrent-site', latitude: '35.1', longitude: '139.1' },
      ]);
      transaction.post.create.mockResolvedValue({ id: 'post-4', siteId: 'concurrent-site' });

      const result = await service.create('user-1', {
        location: {
          prefecture: '東京都',
          normalizedName: '同時登録地点',
          formattedAddress: '東京都A市',
          lat: 35.1,
          lng: 139.1,
        },
        photoUrl: 'https://example.com/concurrent.jpg',
      });

      expect(result.siteId).toBe('concurrent-site');
      expect(prisma.$transaction).toHaveBeenCalledTimes(2);
      expect(transaction.sacredSite.create).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('投稿が存在する場合、詳細を返す', async () => {
      prisma.post.findUnique.mockResolvedValue({
        id: 'post-1',
        userId: 'user-1',
        siteId: 'site-1',
        photoUrl: 'https://example.com/a.jpg',
        caption: 'テスト',
        postedAt: new Date('2026-01-01'),
        deletedAt: null,
      });

      const result = await service.findOne('post-1');

      expect(result.id).toBe('post-1');
    });

    it('投稿が存在しない場合、404を投げる', async () => {
      prisma.post.findUnique.mockResolvedValue(null);

      await expect(service.findOne('not-exist')).rejects.toThrow(AppException);
    });

    it('削除済みの投稿の場合、404を投げる', async () => {
      prisma.post.findUnique.mockResolvedValue({
        id: 'post-1',
        deletedAt: new Date(),
      });

      await expect(service.findOne('post-1')).rejects.toThrow(AppException);
    });
  });

  describe('remove', () => {
    it('投稿者本人の場合、削除(deletedAt更新)する', async () => {
      prisma.post.findUnique.mockResolvedValue({
        id: 'post-1',
        userId: 'user-1',
        deletedAt: null,
      });
      prisma.post.update.mockResolvedValue({});

      await service.remove('post-1', 'user-1', 'user');

      expect(prisma.post.update).toHaveBeenCalledWith({
        where: { id: 'post-1' },
        data: { deletedAt: expect.any(Date) as Date },
      });
    });

    it('管理者の場合、他ユーザーの投稿を削除できる', async () => {
      prisma.post.findUnique.mockResolvedValue({
        id: 'post-1',
        userId: 'user-1',
        deletedAt: null,
      });
      prisma.post.update.mockResolvedValue({});

      await service.remove('post-1', 'admin-1', 'admin');

      expect(prisma.post.update).toHaveBeenCalledWith({
        where: { id: 'post-1' },
        data: { deletedAt: expect.any(Date) as Date },
      });
    });

    it('投稿者本人でない一般ユーザーの場合、403を投げる', async () => {
      prisma.post.findUnique.mockResolvedValue({
        id: 'post-1',
        userId: 'user-1',
        deletedAt: null,
      });

      await expect(service.remove('post-1', 'other-user', 'user')).rejects.toMatchObject({
        code: 'FORBIDDEN',
        status: 403,
      });
    });

    it('投稿が存在しない場合、404を投げる', async () => {
      prisma.post.findUnique.mockResolvedValue(null);

      await expect(service.remove('not-exist', 'user-1', 'user')).rejects.toThrow(AppException);
    });
  });

  describe('findAll', () => {
    it('絞り込み条件なしで投稿一覧とページ情報を返す', async () => {
      prisma.post.findMany.mockResolvedValue([
        {
          id: 'post-1',
          userId: 'user-1',
          siteId: 'site-1',
          photoUrl: 'https://example.com/a.jpg',
          caption: 'テスト',
          postedAt: new Date('2026-01-01'),
        },
      ]);
      prisma.post.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 20, skip: 0 });

      expect(result.items).toHaveLength(1);
      expect(result.totalCount).toBe(1);
      expect(result.hasNext).toBe(false);
    });

    it('deletedAt: null が絞り込み条件に必ず含まれる(削除済み投稿の除外)', async () => {
      prisma.post.findMany.mockResolvedValue([]);
      prisma.post.count.mockResolvedValue(0);

      await service.findAll({ page: 1, limit: 20, skip: 0 });

      expect(prisma.post.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ deletedAt: null }) as object,
        }),
      );
    });

    it('siteIdが指定された場合、絞り込み条件に含まれる', async () => {
      prisma.post.findMany.mockResolvedValue([]);
      prisma.post.count.mockResolvedValue(0);

      await service.findAll({ page: 1, limit: 20, skip: 0, siteId: 'site-1' });

      expect(prisma.post.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ siteId: 'site-1' }) as object,
        }),
      );
    });
  });
});
