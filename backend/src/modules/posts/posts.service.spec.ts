import { Test } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service';
import { PostsService } from './posts.service';

describe('PostsService', () => {
  const prisma = {
    sacredSite: { findFirst: jest.fn() },
    mountain: { findFirst: jest.fn() },
    post: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };
  let service: PostsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [PostsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get(PostsService);
  });

  it('公開済み聖地をマスタIDだけで選択して投稿する', async () => {
    prisma.sacredSite.findFirst.mockResolvedValue({ id: 'site-1' });
    prisma.post.create.mockResolvedValue({ id: 'post-1', siteId: 'site-1', mountainId: null });

    await expect(
      service.create('user-1', { siteId: 'site-1', photoUrl: '/uploads/a.jpg' }),
    ).resolves.toEqual({ postId: 'post-1', siteId: 'site-1', mountainId: null });
    expect(prisma.sacredSite.findFirst).toHaveBeenCalledWith({
      where: { id: 'site-1', isPublished: true },
      select: { id: true },
    });
    expect(prisma.post.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ siteId: 'site-1', mountainId: null }) as object,
    });
  });

  it('公開済み山をマスタIDだけで選択して投稿する', async () => {
    prisma.mountain.findFirst.mockResolvedValue({ id: 'mountain-1' });
    prisma.post.create.mockResolvedValue({ id: 'post-2', siteId: null, mountainId: 'mountain-1' });

    await expect(
      service.create('user-1', { mountainId: 'mountain-1', photoUrl: '/uploads/b.jpg' }),
    ).resolves.toEqual({ postId: 'post-2', siteId: null, mountainId: 'mountain-1' });
  });

  it('山と聖地の両方またはどちらも指定しない投稿を拒否する', async () => {
    await expect(service.create('user-1', { photoUrl: '/uploads/a.jpg' })).rejects.toMatchObject({
      status: 400,
    });
    await expect(
      service.create('user-1', {
        siteId: 'site-1',
        mountainId: 'mountain-1',
        photoUrl: '/uploads/a.jpg',
      }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('非公開または存在しないマスタへの投稿を拒否する', async () => {
    prisma.sacredSite.findFirst.mockResolvedValue(null);
    await expect(
      service.create('user-1', { siteId: 'site-1', photoUrl: '/uploads/a.jpg' }),
    ).rejects.toMatchObject({ status: 404 });
    expect(prisma.post.create).not.toHaveBeenCalled();
  });

  it('削除済み投稿を一覧から除外する', async () => {
    prisma.post.findMany.mockResolvedValue([]);
    prisma.post.count.mockResolvedValue(0);
    await service.findAll({ page: 1, limit: 20, skip: 0 });
    expect(prisma.post.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ deletedAt: null }) as object }),
    );
  });

  it('投稿者本人は投稿を論理削除できる', async () => {
    prisma.post.findUnique.mockResolvedValue({ id: 'post-1', userId: 'user-1', deletedAt: null });
    prisma.post.update.mockResolvedValue({});
    await service.remove('post-1', 'user-1', 'user');
    expect(prisma.post.update).toHaveBeenCalledWith({
      where: { id: 'post-1' },
      data: { deletedAt: expect.any(Date) as Date },
    });
  });
});
