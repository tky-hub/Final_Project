import { Test, TestingModule } from '@nestjs/testing';
import { PostsService } from './posts.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AppException } from '../../common/exceptions/app-exception';

describe('PostsService', () => {
  let service: PostsService;
  let prisma: {
    sacredSite: { findUnique: jest.Mock };
    post: {
      create: jest.Mock;
      findMany: jest.Mock;
      count: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      sacredSite: { findUnique: jest.fn() },
      post: {
        create: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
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

      await service.remove('post-1', 'user-1');

      expect(prisma.post.update).toHaveBeenCalledWith({
        where: { id: 'post-1' },
        data: { deletedAt: expect.any(Date) as Date },
      });
    });

    it('投稿者本人でない場合、403を投げる', async () => {
      prisma.post.findUnique.mockResolvedValue({
        id: 'post-1',
        userId: 'user-1',
        deletedAt: null,
      });

      await expect(service.remove('post-1', 'other-user')).rejects.toMatchObject({
        code: 'FORBIDDEN',
        status: 403,
      });
    });

    it('投稿が存在しない場合、404を投げる', async () => {
      prisma.post.findUnique.mockResolvedValue(null);

      await expect(service.remove('not-exist', 'user-1')).rejects.toThrow(AppException);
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
