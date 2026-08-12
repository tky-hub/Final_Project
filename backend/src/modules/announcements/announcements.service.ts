import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AnnouncementsService {
  constructor(private readonly prisma: PrismaService) {}

  findPublished() {
    return this.prisma.announcement.findMany({
      where: {
        mountainId: null,
        publishedAt: { lte: new Date() },
      },
      select: {
        id: true,
        title: true,
        content: true,
        publishedAt: true,
      },
      orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
    });
  }
}
