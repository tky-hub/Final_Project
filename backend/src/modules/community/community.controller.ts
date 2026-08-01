import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { BetterAuthGuard } from '../../auth/better-auth.guard';
import { CurrentUserId } from '../../auth/current-user-id.decorator';
import { PaginatedResponse } from '../../common/dto/paginated-response.dto';
import { CommunityRateLimitGuard } from './community-rate-limit.guard';
import { CommunityService } from './community.service';
import { CreateThreadDto } from './dto/create-thread.dto';
import { CreateReportDto } from './dto/create-report.dto';
import { CreateCommentDto } from './dto/create-comment.dto';
import { FindCommentsQueryDto } from './dto/find-comments-query.dto';
import { FindThreadsQueryDto } from './dto/find-threads-query.dto';
import { FindReportsQueryDto } from './dto/find-reports-query.dto';
import { CommentResponseDto } from './dto/comment-response.dto';
import { ReportResponseDto } from './dto/report-response.dto';
import { PublicProfileDto, ThreadDetailDto, ThreadSummaryDto } from './dto/thread-response.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { UpdateThreadDto } from './dto/update-thread.dto';

@Controller('community')
@UseGuards(BetterAuthGuard, CommunityRateLimitGuard)
export class CommunityController {
  constructor(private readonly communityService: CommunityService) {}

  @Get('threads')
  findAll(@Query() query: FindThreadsQueryDto): Promise<PaginatedResponse<ThreadSummaryDto>> {
    return this.communityService.findAll(query);
  }

  @Post('threads')
  create(@CurrentUserId() userId: string, @Body() dto: CreateThreadDto): Promise<ThreadSummaryDto> {
    return this.communityService.create(userId, dto);
  }

  @Get('threads/:id/comments')
  findComments(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Query() query: FindCommentsQueryDto,
  ): Promise<PaginatedResponse<CommentResponseDto>> {
    return this.communityService.findComments(id, query);
  }

  @Post('threads/:id/comments')
  createComment(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUserId() userId: string,
    @Body() dto: CreateCommentDto,
  ): Promise<CommentResponseDto> {
    return this.communityService.createComment(id, userId, dto);
  }

  @Get('threads/:id')
  findOne(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string): Promise<ThreadDetailDto> {
    return this.communityService.findOne(id);
  }

  @Patch('threads/:id')
  update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUserId() userId: string,
    @Body() dto: UpdateThreadDto,
  ): Promise<ThreadSummaryDto> {
    return this.communityService.update(id, userId, dto);
  }

  @Delete('threads/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUserId() userId: string,
  ): Promise<void> {
    return this.communityService.remove(id, userId);
  }

  @Patch('comments/:id')
  updateComment(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUserId() userId: string,
    @Body() dto: UpdateCommentDto,
  ): Promise<CommentResponseDto> {
    return this.communityService.updateComment(id, userId, dto);
  }

  @Delete('comments/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeComment(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUserId() userId: string,
  ): Promise<void> {
    return this.communityService.removeComment(id, userId);
  }

  @Post('reports')
  createReport(
    @CurrentUserId() userId: string,
    @Body() dto: CreateReportDto,
  ): Promise<ReportResponseDto> {
    return this.communityService.createReport(userId, dto);
  }

  @Get('reports/mine')
  findMyReports(
    @CurrentUserId() userId: string,
    @Query() query: FindReportsQueryDto,
  ): Promise<PaginatedResponse<ReportResponseDto>> {
    return this.communityService.findMyReports(userId, query);
  }

  @Get('users/:userId/profile')
  findPublicProfile(@Param('userId') userId: string): Promise<PublicProfileDto> {
    return this.communityService.findPublicProfile(userId);
  }
}
