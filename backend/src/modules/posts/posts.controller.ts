import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { PostResponseDto } from './dto/post-response.dto';
import { FindPostsQueryDto } from './dto/find-posts-query.dto';
import { PostSummaryDto } from './dto/post-summary.dto';
import { PaginatedResponse } from '../../common/dto/paginated-response.dto';
import { BetterAuthGuard } from '../../auth/better-auth.guard';
import { CurrentUserId } from '../../auth/current-user-id.decorator';
import { CurrentUserRole } from '../../auth/current-user-role.decorator';
import { UserRole } from '../../auth/user-role';

@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  /**
   * POST /api/posts
   * location/resolve(#75)で確定した座標・聖地IDを保存する。
   */
  @Post()
  @UseGuards(BetterAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentUserId() userId: string,
    @Body() dto: CreatePostDto,
  ): Promise<PostResponseDto> {
    return this.postsService.create(userId, dto);
  }

  /**
   * GET /api/posts
   * 投稿一覧取得（聖地ID・エリア・ユーザーIDでの絞り込み対応。API設計書4-3参照）。
   * 未ログインでも閲覧可能な想定のため、認証必須にはしていない。
   */
  @Get()
  async findAll(@Query() query: FindPostsQueryDto): Promise<PaginatedResponse<PostSummaryDto>> {
    return this.postsService.findAll(query);
  }

  /**
   * GET /api/posts/:id
   * 投稿詳細を取得する。
   * 【注意】URLパスの一部(:id)を受け取るため @Param() を使う（@Query()ではない）。
   */
  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) postId: string): Promise<PostSummaryDto> {
    return this.postsService.findOne(postId);
  }

  /**
   * DELETE /api/posts/:id
   * 投稿を削除する（投稿者本人または管理者。API設計書4-3参照）。
   * ソフトデリート方式のため、実際にはdeletedAtを更新するだけ（posts.service.ts参照）。
   */
  @Delete(':id')
  @UseGuards(BetterAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', ParseUUIDPipe) postId: string,
    @CurrentUserId() userId: string,
    @CurrentUserRole() role: UserRole,
  ): Promise<void> {
    return this.postsService.remove(postId, userId, role);
  }
}
