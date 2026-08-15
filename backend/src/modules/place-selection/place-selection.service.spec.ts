import { Test } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service';
import { PlaceSelectionService } from './place-selection.service';

describe('PlaceSelectionService', () => {
  const prisma = {
    mountain: { findMany: jest.fn(), findFirst: jest.fn() },
    sacredSite: { findMany: jest.fn(), findFirst: jest.fn() },
    placeRegistrationRequest: {
      findFirst: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };
  let service: PlaceSelectionService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [PlaceSelectionService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get(PlaceSelectionService);
  });

  it('公開済みの山と聖地だけを都道府県・キーワードで検索する', async () => {
    prisma.mountain.findMany.mockResolvedValue([
      { id: 'm1', name: '高尾山', nameKana: 'たかおさん', prefecture: '東京都', latitude: '35.6', longitude: '139.2', sourceUrl: null, verifiedAt: null },
    ]);
    prisma.sacredSite.findMany.mockResolvedValue([]);
    const result = await service.findCandidates({ prefecture: '東京都', keyword: '高尾' });
    expect(result[0]).toMatchObject({ type: 'mountain', id: 'm1', lat: 35.6 });
    expect(prisma.mountain.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          isPublished: true,
          sourceUrl: { not: null },
          verifiedAt: { not: null },
        }) as object,
      }),
    );
  });

  it('同じ利用者の同一確認待ち申請を拒否する', async () => {
    prisma.placeRegistrationRequest.findFirst.mockResolvedValue({ id: 'existing' });
    await expect(
      service.createRequest('user-1', { placeType: 'sacred_site', name: '薬王院', prefecture: '東京都' }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it('管理者が公開済みマスタへ紐付けて承認する', async () => {
    prisma.placeRegistrationRequest.findUnique.mockResolvedValue({
      id: 'request-1', placeType: 'mountain', status: 'pending',
    });
    prisma.mountain.findFirst.mockResolvedValue({ id: 'mountain-1' });
    prisma.placeRegistrationRequest.update.mockResolvedValue({ id: 'request-1', status: 'approved' });
    await service.reviewRequest('request-1', 'admin-1', {
      status: 'approved', approvedPlaceId: 'mountain-1',
    });
    expect(prisma.placeRegistrationRequest.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ approvedMountainId: 'mountain-1', approvedSiteId: null }) as object }),
    );
  });
});
