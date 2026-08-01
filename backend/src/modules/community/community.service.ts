import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { ErrorCode } from '../../common/constants/error-code.enum';
import { PaginatedResponse, buildPaginatedResponse } from '../../common/dto/paginated-response.dto';
import { AppException } from '../../common/exceptions/app-exception';
import {
  CommentRecord,
  CommunityRepository,
  ReportRecord,
  ThreadRecord,
} from './community.repository';
import { CommentResponseDto } from './dto/comment-response.dto';
import { CreateCommentDto } from './dto/create-comment.dto';
import { CreateThreadDto } from './dto/create-thread.dto';
import { CreateReportDto, ReportReasonCode, ReportTargetType } from './dto/create-report.dto';
import { FindCommentsQueryDto } from './dto/find-comments-query.dto';
import { FindThreadsQueryDto } from './dto/find-threads-query.dto';
import { FindReportsQueryDto } from './dto/find-reports-query.dto';
import { ReportResponseDto } from './dto/report-response.dto';
import { PublicProfileDto, ThreadDetailDto, ThreadSummaryDto } from './dto/thread-response.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { UpdateThreadDto } from './dto/update-thread.dto';

const SAFETY_NOTICE =
  'コミュニティの情報は安全を保証するものではありません。天候・交通・登山道などの最新情報は、自治体や山岳管理者などの公式情報を確認してください。';

const WITHDRAWN_USER_NICKNAME = '退会済みユーザー';

@Injectable()
export class CommunityService {
  constructor(private readonly repository: CommunityRepository) {}

  async findAll(query: FindThreadsQueryDto): Promise<PaginatedResponse<ThreadSummaryDto>> {
    const createdAt = this.buildCreatedAtFilter(query);
    const where: Prisma.ThreadWhereInput = {
      deletedAt: null,
      status: query.status ?? { not: 'deleted' },
      ...(query.mountainId ? { mountainId: query.mountainId } : {}),
      ...(createdAt ? { createdAt } : {}),
      ...(query.keyword
        ? {
            OR: [
              { title: { contains: query.keyword, mode: 'insensitive' } },
              { description: { contains: query.keyword, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [threads, totalCount] = await this.repository.findThreads(where, query.skip, query.limit);

    return buildPaginatedResponse(
      threads.map((thread) => this.toSummary(thread)),
      totalCount,
      query.page,
      query.limit,
    );
  }

  async findOne(threadId: string): Promise<ThreadDetailDto> {
    const thread = await this.repository.findThreadById(threadId);

    if (!thread) {
      throw new AppException({
        code: ErrorCode.THREAD_NOT_FOUND,
        message: 'スレッドが見つかりません',
        statusCode: HttpStatus.NOT_FOUND,
      });
    }

    return {
      ...this.toSummary(thread),
      safetyNotice: SAFETY_NOTICE,
    };
  }

  async findComments(
    threadId: string,
    query: FindCommentsQueryDto,
  ): Promise<PaginatedResponse<CommentResponseDto>> {
    await this.requireVisibleThread(threadId);
    const [comments, totalCount] = await this.repository.findComments(
      threadId,
      query.skip,
      query.limit,
    );

    return buildPaginatedResponse(
      comments.map((comment) => this.toCommentResponse(comment)),
      totalCount,
      query.page,
      query.limit,
    );
  }

  async createComment(
    threadId: string,
    userId: string,
    dto: CreateCommentDto,
  ): Promise<CommentResponseDto> {
    const thread = await this.repository.findThreadById(threadId);

    if (!thread || thread.status !== 'open') {
      throw new AppException({
        code: ErrorCode.THREAD_NOT_FOUND,
        message: 'コメントを投稿できるスレッドが見つかりません',
        statusCode: HttpStatus.NOT_FOUND,
      });
    }

    const comment = await this.repository.createComment(threadId, userId, dto.content, new Date());

    if (!comment) {
      throw new AppException({
        code: ErrorCode.CONFLICT,
        message: 'スレッドの状態が変更されました。再読み込みしてください',
        statusCode: HttpStatus.CONFLICT,
      });
    }

    return this.toCommentResponse(comment);
  }

  async create(userId: string, dto: CreateThreadDto): Promise<ThreadSummaryDto> {
    await this.ensureMountainExists(dto.mountainId);
    const createdAt = new Date();
    const thread = await this.repository.createThread({
      userId,
      mountainId: dto.mountainId ?? null,
      title: dto.title,
      description: dto.description ?? null,
      commentCount: 0,
      status: 'open',
      lastCommentedAt: createdAt,
      createdAt,
    });

    return this.toSummary(thread);
  }

  async update(threadId: string, userId: string, dto: UpdateThreadDto): Promise<ThreadSummaryDto> {
    const ownership = await this.requireOwnedThread(threadId, userId);
    const hasMutableField =
      dto.title !== undefined || dto.description !== undefined || dto.mountainId !== undefined;

    if (!hasMutableField) {
      throw new AppException({
        code: ErrorCode.VALIDATION_ERROR,
        message: '更新する項目を1つ以上指定してください',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }

    await this.ensureMountainExists(dto.mountainId);
    const thread = await this.repository.updateThread(threadId, new Date(dto.updatedAt), {
      ...(dto.title !== undefined ? { title: dto.title } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.mountainId !== undefined ? { mountainId: dto.mountainId } : {}),
    });

    if (!thread) {
      throw new AppException({
        code: ErrorCode.CONFLICT,
        message: 'スレッドは他の操作によって更新されています。再読み込みしてください',
        statusCode: HttpStatus.CONFLICT,
        details: [{ currentUpdatedAt: ownership.updatedAt }],
      });
    }

    return this.toSummary(thread);
  }

  async remove(threadId: string, userId: string): Promise<void> {
    await this.requireOwnedThread(threadId, userId);
    await this.repository.softDeleteThread(threadId, new Date());
  }

  async updateComment(
    commentId: string,
    userId: string,
    dto: UpdateCommentDto,
  ): Promise<CommentResponseDto> {
    const ownership = await this.requireOwnedComment(commentId, userId);
    const comment = await this.repository.updateComment(
      commentId,
      new Date(dto.updatedAt),
      dto.content,
    );

    if (!comment) {
      throw new AppException({
        code: ErrorCode.CONFLICT,
        message: 'コメントは他の操作によって更新されています。再読み込みしてください',
        statusCode: HttpStatus.CONFLICT,
        details: [{ currentUpdatedAt: ownership.updatedAt }],
      });
    }

    return this.toCommentResponse(comment);
  }

  async removeComment(commentId: string, userId: string): Promise<void> {
    const ownership = await this.requireOwnedComment(commentId, userId);
    const deleted = await this.repository.softDeleteComment(
      commentId,
      ownership.threadId,
      new Date(),
    );

    if (!deleted) {
      throw new AppException({
        code: ErrorCode.CONFLICT,
        message: 'コメントは他の操作によって削除されています。再読み込みしてください',
        statusCode: HttpStatus.CONFLICT,
      });
    }
  }

  async createReport(userId: string, dto: CreateReportDto): Promise<ReportResponseDto> {
    if (!(await this.repository.reportTargetExists(dto.targetType, dto.targetId))) {
      throw new AppException({
        code: ErrorCode.REPORT_TARGET_NOT_FOUND,
        message: '通報対象が見つかりません',
        statusCode: HttpStatus.NOT_FOUND,
      });
    }

    if (await this.repository.unresolvedReportExists(userId, dto.targetType, dto.targetId)) {
      throw this.duplicateReportException();
    }

    try {
      const report = await this.repository.createReport({
        reporterUserId: userId,
        targetType: dto.targetType,
        targetId: dto.targetId,
        reasonCode: dto.reasonCode,
        detail: dto.detail || null,
        status: 'pending',
      });
      return this.toReportResponse(report);
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw this.duplicateReportException();
      }
      throw error;
    }
  }

  async findMyReports(
    userId: string,
    query: FindReportsQueryDto,
  ): Promise<PaginatedResponse<ReportResponseDto>> {
    const [reports, totalCount] = await this.repository.findReportsByUser(
      userId,
      query.skip,
      query.limit,
    );
    return buildPaginatedResponse(
      reports.map((report) => this.toReportResponse(report)),
      totalCount,
      query.page,
      query.limit,
    );
  }

  async findPublicProfile(userId: string): Promise<PublicProfileDto> {
    const user = await this.repository.findPublicProfile(userId);

    if (!user) {
      throw new AppException({
        code: ErrorCode.USER_PROFILE_NOT_FOUND,
        message: '公開プロフィールが見つかりません',
        statusCode: HttpStatus.NOT_FOUND,
      });
    }

    return {
      userId: user.id,
      nickname: user.profile?.nickname ?? 'ユーザー',
      avatarUrl: user.profile?.avatarUrl ?? null,
      bio: user.profile?.bio ?? null,
      profileRegistered: user.profile !== null,
    };
  }

  private async ensureMountainExists(mountainId?: string | null): Promise<void> {
    if (!mountainId) {
      return;
    }

    if (!(await this.repository.mountainExists(mountainId))) {
      throw new AppException({
        code: ErrorCode.MOUNTAIN_NOT_FOUND,
        message: '指定された山が見つかりません',
        statusCode: HttpStatus.NOT_FOUND,
      });
    }
  }

  private async requireVisibleThread(threadId: string): Promise<ThreadRecord> {
    const thread = await this.repository.findThreadById(threadId);

    if (!thread) {
      throw new AppException({
        code: ErrorCode.THREAD_NOT_FOUND,
        message: 'スレッドが見つかりません',
        statusCode: HttpStatus.NOT_FOUND,
      });
    }

    return thread;
  }

  private async requireOwnedComment(commentId: string, userId: string) {
    const comment = await this.repository.findCommentOwnership(commentId);

    if (
      !comment ||
      comment.deletedAt ||
      comment.thread.deletedAt ||
      comment.thread.status === 'deleted'
    ) {
      throw new AppException({
        code: ErrorCode.COMMENT_NOT_FOUND,
        message: 'コメントが見つかりません',
        statusCode: HttpStatus.NOT_FOUND,
      });
    }

    if (comment.userId !== userId) {
      throw AppException.forbidden('このコメントを変更する権限がありません');
    }

    return comment;
  }

  private async requireOwnedThread(threadId: string, userId: string) {
    const thread = await this.repository.findThreadOwnership(threadId);

    if (!thread || thread.deletedAt) {
      throw new AppException({
        code: ErrorCode.THREAD_NOT_FOUND,
        message: 'スレッドが見つかりません',
        statusCode: HttpStatus.NOT_FOUND,
      });
    }

    if (thread.userId !== userId) {
      throw AppException.forbidden('このスレッドを変更する権限がありません');
    }

    return thread;
  }

  private buildCreatedAtFilter(query: FindThreadsQueryDto): Prisma.DateTimeFilter | undefined {
    const from = query.createdFrom ? new Date(query.createdFrom) : undefined;
    const to = query.createdTo ? new Date(query.createdTo) : undefined;

    if (from && to && from > to) {
      throw new AppException({
        code: ErrorCode.VALIDATION_ERROR,
        message: '作成日の開始日時は終了日時以前を指定してください',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }

    if (!from && !to) {
      return undefined;
    }

    return {
      ...(from ? { gte: from } : {}),
      ...(to ? { lte: to } : {}),
    };
  }

  private toSummary(thread: ThreadRecord): ThreadSummaryDto {
    return {
      id: thread.id,
      title: thread.title,
      description: thread.description,
      commentCount: thread.commentCount,
      status: thread.status,
      lastCommentedAt: thread.lastCommentedAt,
      createdAt: thread.createdAt,
      updatedAt: thread.updatedAt,
      author: {
        userId: thread.user.id,
        nickname:
          thread.user.status === 'withdrawn'
            ? WITHDRAWN_USER_NICKNAME
            : (thread.user.profile?.nickname ?? 'ユーザー'),
        avatarUrl: thread.user.profile?.avatarUrl ?? null,
      },
      mountain: thread.mountain,
    };
  }

  private toCommentResponse(comment: CommentRecord): CommentResponseDto {
    return {
      id: comment.id,
      threadId: comment.threadId,
      content: comment.content,
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
      author: {
        userId: comment.user.id,
        nickname:
          comment.user.status === 'withdrawn'
            ? WITHDRAWN_USER_NICKNAME
            : (comment.user.profile?.nickname ?? 'ユーザー'),
        avatarUrl: comment.user.profile?.avatarUrl ?? null,
      },
    };
  }

  private toReportResponse(report: ReportRecord): ReportResponseDto {
    return {
      id: report.id,
      targetType: report.targetType as ReportTargetType,
      targetId: report.targetId,
      reasonCode: report.reasonCode as ReportReasonCode,
      detail: report.detail,
      status: report.status,
      createdAt: report.createdAt,
    };
  }

  private duplicateReportException(): AppException {
    return new AppException({
      code: ErrorCode.CONFLICT,
      message: 'この対象への未対応の通報は既に登録されています',
      statusCode: HttpStatus.CONFLICT,
    });
  }

  private isUniqueConstraintError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: unknown }).code === 'P2002'
    );
  }
}
