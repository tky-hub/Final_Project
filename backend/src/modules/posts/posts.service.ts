import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AppException } from '../../common/exceptions/app-exception';
import { CreatePostDto } from './dto/create-post.dto';
import { PostResponseDto } from './dto/post-response.dto';
import { FindPostsQueryDto } from './dto/find-posts-query.dto';
import { PostSummaryDto } from './dto/post-summary.dto';
import { PaginatedResponse, buildPaginatedResponse } from '../../common/dto/paginated-response.dto';

@Injectable()
export class PostsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 投稿を作成する。
   * 【設計メモ】バッジ付与ロジックは①担当(バッジ図鑑バックエンド)の実装範囲のため、
   * ここでは判定を行わず badgeAcquired は常に false を返す。
   */
  async create(userId: string, dto: CreatePostDto): Promise<PostResponseDto> {
    // site_idが実在する聖地かを確認する
    const site = await this.prisma.sacredSite.findUnique({
      where: { id: dto.siteId },
    });

    if (!site) {
      throw AppException.notFound('指定された聖地が見つかりません');
    }

    const post = await this.prisma.post.create({
      data: {
        userId,
        siteId: dto.siteId,
        photoUrl: dto.photoUrl,
        caption: dto.caption,
        postedAt: new Date(),
      },
    });

    return {
      postId: post.id,
      siteId: post.siteId,
      badgeAcquired: false,
    };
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
   * 投稿を削除する（投稿者本人のみ）。
   * 【確定・DB設計書3-9参照】物理削除ではなくソフトデリート方式。
   * deletedAtに削除日時をセットし、レコード自体は保持する。
   */
  async remove(postId: string, userId: string): Promise<void> {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
    });

    if (!post || post.deletedAt) {
      throw AppException.notFound('投稿が見つかりません');
    }

    if (post.userId !== userId) {
      throw AppException.forbidden('この操作を行う権限がありません');
    }

    await this.prisma.post.update({
      where: { id: postId },
      data: { deletedAt: new Date() },
    });
  }
}
