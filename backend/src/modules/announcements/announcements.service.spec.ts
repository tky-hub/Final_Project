import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service';
import { AnnouncementsService } from './announcements.service';

describe('AnnouncementsService', () => {
  const now = new Date('2026-08-13T00:00:00.000Z');
  let service: AnnouncementsService;
  let findMany: jest.Mock;

  beforeEach(async () => {
    jest.useFakeTimers().setSystemTime(now);
    findMany = jest.fn().mockResolvedValue([]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnnouncementsService,
        { provide: PrismaService, useValue: { announcement: { findMany } } },
      ],
    }).compile();

    service = module.get(AnnouncementsService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('公開済みで山に紐づかない一般お知らせだけを新しい順に取得する', async () => {
    await service.findPublished();

    expect(findMany).toHaveBeenCalledWith({
      where: {
        mountainId: null,
        publishedAt: { lte: now },
      },
      select: {
        id: true,
        title: true,
        content: true,
        publishedAt: true,
      },
      orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
    });
  });
});
