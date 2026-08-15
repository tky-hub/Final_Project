import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { buildPaginatedResponse, PaginatedResponse } from '../../common/dto/paginated-response.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { FindMemoriesQueryDto } from './dto/find-memories-query.dto';
import { MemoryItemDto, MemorySummaryDto } from './dto/memory-response.dto';

@Injectable()
export class MemoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    userId: string,
    query: FindMemoriesQueryDto,
  ): Promise<PaginatedResponse<MemoryItemDto>> {
    const where = this.buildWhere(userId, query.yearMonth);
    const select = {
      id: true,
      photoUrl: true,
      caption: true,
      postedAt: true,
      site: {
        select: {
          id: true,
          name: true,
          prefecture: true,
          mountain: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      mountain: {
        select: { id: true, name: true, prefecture: true },
      },
    } satisfies Prisma.PostSelect;

    const [posts, totalCount] = await this.prisma.$transaction([
      this.prisma.post.findMany({
        where,
        select,
        orderBy: [{ postedAt: query.sort }, { id: query.sort }],
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.post.count({ where }),
    ]);

    return buildPaginatedResponse(
      posts.map((post) => ({
        postId: post.id,
        photoUrl: post.photoUrl,
        caption: post.caption,
        recordedAt: post.postedAt.toISOString(),
        placeType: post.site ? ('sacred_site' as const) : ('mountain' as const),
        site: post.site
          ? { id: post.site.id, name: post.site.name, prefecture: post.site.prefecture }
          : null,
        mountain: post.mountain
          ? { id: post.mountain.id, name: post.mountain.name, prefecture: post.mountain.prefecture }
          : post.site?.mountain
          ? {
              id: post.site.mountain.id,
              name: post.site.mountain.name,
            }
          : null,
      })),
      totalCount,
      query.page,
      query.limit,
    );
  }

  async getSummary(userId: string): Promise<MemorySummaryDto> {
    const where = this.buildWhere(userId);
    const [uniqueSites, aggregate] = await this.prisma.$transaction([
      this.prisma.post.findMany({
        where,
        distinct: ['siteId', 'mountainId'],
        select: {
          site: {
            select: {
              id: true,
              prefecture: true,
              mountainId: true,
            },
          },
          mountain: { select: { id: true, prefecture: true } },
        },
      }),
      this.prisma.post.aggregate({
        where,
        _count: { _all: true },
        _max: { postedAt: true },
      }),
    ]);

    return {
      recordCount: aggregate._count._all,
      mountainCount: new Set(
        uniqueSites.flatMap(({ site, mountain }) =>
          mountain ? [mountain.id] : site?.mountainId ? [site.mountainId] : [],
        ),
      ).size,
      siteCount: new Set(uniqueSites.flatMap(({ site }) => (site ? [site.id] : []))).size,
      prefectureCount: new Set(
        uniqueSites.flatMap(({ site, mountain }) =>
          site ? [site.prefecture] : mountain ? [mountain.prefecture] : [],
        ),
      ).size,
      lastRecordedAt: aggregate._max.postedAt?.toISOString() ?? null,
    };
  }

  private buildWhere(userId: string, yearMonth?: string): Prisma.PostWhereInput {
    return {
      userId,
      deletedAt: null,
      ...(yearMonth ? { postedAt: this.toMonthRange(yearMonth) } : {}),
    };
  }

  private toMonthRange(yearMonth: string): Prisma.DateTimeFilter {
    const [year, month] = yearMonth.split('-').map(Number);
    return {
      gte: new Date(Date.UTC(year, month - 1, 1)),
      lt: new Date(Date.UTC(year, month, 1)),
    };
  }
}
