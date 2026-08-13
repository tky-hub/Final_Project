import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AppException } from '../../common/exceptions/app-exception';
import { ErrorCode } from '../../common/constants/error-code.enum';
import { CreatePostDto } from './dto/create-post.dto';
import { PostResponseDto } from './dto/post-response.dto';
import { FindPostsQueryDto } from './dto/find-posts-query.dto';
import { PostSummaryDto } from './dto/post-summary.dto';
import { PaginatedResponse, buildPaginatedResponse } from '../../common/dto/paginated-response.dto';
import { UserRole } from '../../auth/user-role';

@Injectable()
export class PostsService {
  private static readonly NEARBY_SITE_TOLERANCE = 0.001;
  private static readonly USER_CATEGORY = {
    id: '10000000-0000-4000-8000-000000000003',
    name: 'ユーザー投稿',
    sortOrder: 999,
  } as const;

  constructor(private readonly prisma: PrismaService) {}

  /** 投稿を作成する。 */
  async create(userId: string, dto: CreatePostDto): Promise<PostResponseDto> {
    if (Boolean(dto.siteId) === Boolean(dto.location)) {
      throw new AppException({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'siteIdまたはlocationのどちらか一方を指定してください',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }

    if (dto.location) {
      return this.createWithResolvedLocation(userId, dto);
    }
    const siteId = dto.siteId!;

    // site_idが実在する聖地かを確認する
    const site = await this.prisma.sacredSite.findUnique({
      where: { id: siteId },
    });

    if (!site) {
      throw AppException.notFound('指定された聖地が見つかりません');
    }

    const post = await this.prisma.post.create({
      data: {
        userId,
        siteId,
        photoUrl: dto.photoUrl,
        caption: dto.caption,
        postedAt: new Date(),
      },
    });

    return {
      postId: post.id,
      siteId: post.siteId,
    };
  }

  private async createWithResolvedLocation(
    userId: string,
    dto: CreatePostDto,
  ): Promise<PostResponseDto> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await this.createWithResolvedLocationTransaction(userId, dto);
      } catch (error) {
        const isRetryableConflict =
          error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034';
        if (!isRetryableConflict || attempt === 2) throw error;
      }
    }

    throw new Error('unreachable');
  }

  private async createWithResolvedLocationTransaction(
    userId: string,
    dto: CreatePostDto,
  ): Promise<PostResponseDto> {
    const location = dto.location!;
    const tolerance = PostsService.NEARBY_SITE_TOLERANCE;

    return this.prisma.$transaction(
      async (tx) => {
        const nearbySites = await tx.sacredSite.findMany({
          where: {
            prefecture: location.prefecture,
            latitude: { gte: location.lat - tolerance, lte: location.lat + tolerance },
            longitude: { gte: location.lng - tolerance, lte: location.lng + tolerance },
          },
          select: { id: true, latitude: true, longitude: true },
          take: 20,
        });

        const nearestSite = nearbySites
          .map((site) => ({
            id: site.id,
            distance:
              (Number(site.latitude) - location.lat) ** 2 +
              (Number(site.longitude) - location.lng) ** 2,
          }))
          .sort((a, b) => a.distance - b.distance)[0];

        let siteId = nearestSite?.id;
        if (!siteId) {
          await tx.category.upsert({
            where: { id: PostsService.USER_CATEGORY.id },
            create: PostsService.USER_CATEGORY,
            update: {
              name: PostsService.USER_CATEGORY.name,
              sortOrder: PostsService.USER_CATEGORY.sortOrder,
            },
          });

          const site = await tx.sacredSite.create({
            data: {
              name: location.normalizedName,
              prefecture: location.prefecture,
              latitude: location.lat,
              longitude: location.lng,
              categoryId: PostsService.USER_CATEGORY.id,
              createdBy: userId,
              thumbnailUrl: dto.photoUrl,
            },
            select: { id: true },
          });
          siteId = site.id;
        }

        const post = await tx.post.create({
          data: {
            userId,
            siteId,
            photoUrl: dto.photoUrl,
            caption: dto.caption,
            postedAt: new Date(),
          },
        });

        return { postId: post.id, siteId: post.siteId };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  /**
   * 投稿一覧を取得する（聖地ID・エリア・ユーザーIDでの絞り込み対応）。
   *
   * 【削除済み投稿の扱い】
   * deletedAt が入っている投稿はソフトデリート済みのため、一覧からは除外する
   * （UI設計書③1-6・②6-2参照）。
   */
  async findAll(query: FindPostsQueryDto): Promise<PaginatedResponse<PostSummaryDto>> {
    const where = {
      deletedAt: null,
      ...(query.siteId && { siteId: query.siteId }),
      ...(query.userId && { userId: query.userId }),
      // areaは投稿自体ではなく紐づく聖地の都道府県で絞り込む
      ...(query.area && { site: { prefecture: query.area } }),
    };

    const [posts, totalCount] = await Promise.all([
      this.prisma.post.findMany({
        where,
        orderBy: { postedAt: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.post.count({ where }),
    ]);

    const items: PostSummaryDto[] = posts.map((post) => ({
      id: post.id,
      userId: post.userId,
      siteId: post.siteId,
      photoUrl: post.photoUrl,
      caption: post.caption,
      postedAt: post.postedAt,
    }));

    return buildPaginatedResponse(items, totalCount, query.page, query.limit);
  }

  /**
   * 投稿詳細を取得する。
   * 【削除済み投稿の扱い】ソフトデリート済み（deletedAtが入っている）投稿は
   * 404として扱う（findAllと同様の方針。UI設計書③1-6参照）。
   */
  async findOne(postId: string): Promise<PostSummaryDto> {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
    });

    if (!post || post.deletedAt) {
      throw AppException.notFound('投稿が見つかりません');
    }

    return {
      id: post.id,
      userId: post.userId,
      siteId: post.siteId,
      photoUrl: post.photoUrl,
      caption: post.caption,
      postedAt: post.postedAt,
    };
  }

  /**
   * 投稿を削除する（投稿者本人または管理者）。
   * 【確定・DB設計書3-9参照】物理削除ではなくソフトデリート方式。
   * deletedAtに削除日時をセットし、レコード自体は保持する。
   */
  async remove(postId: string, userId: string, role: UserRole): Promise<void> {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
    });

    if (!post || post.deletedAt) {
      throw AppException.notFound('投稿が見つかりません');
    }

    if (post.userId !== userId && role !== 'admin') {
      throw AppException.forbidden('この操作を行う権限がありません');
    }

    await this.prisma.post.update({
      where: { id: postId },
      data: { deletedAt: new Date() },
    });
  }
}
