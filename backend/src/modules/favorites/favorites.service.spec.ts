import { Test, TestingModule } from '@nestjs/testing';
import { AppException } from '../../common/exceptions/app-exception';
import { PrismaService } from '../../prisma/prisma.service';
import { FavoritesService } from './favorites.service';

describe('FavoritesService', () => {
  let service: FavoritesService;
  let prisma: {
    favoriteMountain: { findMany: jest.Mock; upsert: jest.Mock; deleteMany: jest.Mock };
    mountain: { findUnique: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      favoriteMountain: {
        findMany: jest.fn(),
        upsert: jest.fn(),
        deleteMany: jest.fn(),
      },
      mountain: { findUnique: jest.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [FavoritesService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get(FavoritesService);
  });

  it('お気に入りを山名付きで返す', async () => {
    prisma.favoriteMountain.findMany.mockResolvedValue([
      { mountainId: 'mountain-1', mountain: { name: '高尾山' } },
    ]);

    await expect(service.findAll('user-1')).resolves.toEqual({
      favorites: [{ mountainId: 'mountain-1', mountainName: '高尾山' }],
      count: 1,
    });
  });

  it('複合一意キーへのupsertで重複登録を冪等に扱う', async () => {
    prisma.mountain.findUnique.mockResolvedValue({ id: 'mountain-1' });
    prisma.favoriteMountain.upsert.mockResolvedValue({});

    await expect(service.add('user-1', 'mountain-1')).resolves.toEqual({ status: 'added' });
    expect(prisma.favoriteMountain.upsert).toHaveBeenCalledWith({
      where: { userId_mountainId: { userId: 'user-1', mountainId: 'mountain-1' } },
      create: { userId: 'user-1', mountainId: 'mountain-1' },
      update: {},
    });
  });

  it('存在しない山は登録しない', async () => {
    prisma.mountain.findUnique.mockResolvedValue(null);
    await expect(service.add('user-1', 'missing')).rejects.toBeInstanceOf(AppException);
    expect(prisma.favoriteMountain.upsert).not.toHaveBeenCalled();
  });

  it('解除済みでも安全に解除結果を返す', async () => {
    prisma.favoriteMountain.deleteMany.mockResolvedValue({ count: 0 });
    await expect(service.remove('user-1', 'mountain-1')).resolves.toEqual({ status: 'removed' });
  });

  it('山に関連する聖地を返す', async () => {
    prisma.mountain.findUnique.mockResolvedValue({
      sacredSites: [{ id: 'site-1', name: '薬王院' }],
    });
    await expect(service.findSacredPlaces('mountain-1')).resolves.toEqual({
      sites: [{ id: 'site-1', name: '薬王院' }],
      count: 1,
    });
  });
});
