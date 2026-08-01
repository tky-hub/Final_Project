import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import { createProfileNickname } from '../../auth/auth.utils';
import { AppException } from '../../common/exceptions/app-exception';
import { PrismaService } from '../../prisma/prisma.service';
import { createAvatarObjectKey, UploadedAvatarFile } from './avatar-file';
import { AvatarResponseDto } from './dto/avatar-response.dto';
import { ProfileResponseDto } from './dto/profile-response.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { AVATAR_STORAGE, AvatarStorage } from './storage/avatar-storage';
import { ACCOUNT_AUTH, AccountAuthGateway } from './account-auth.port';
import { AccountResponseDto } from './dto/account-response.dto';
import { UpdateAccountDto } from './dto/update-account.dto';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { Prisma } from '../../generated/prisma/client';
import { buildPaginatedResponse, PaginatedResponse } from '../../common/dto/paginated-response.dto';
import { SubscriptionResponseDto, SubscriptionSummaryDto } from './dto/subscription-response.dto';
import { FindMypageThreadsQueryDto } from './dto/find-mypage-threads-query.dto';
import { MypageThreadSummaryDto } from './dto/mypage-thread-response.dto';

const CURRENT_SUBSCRIPTION_STATUSES = ['active', 'trialing', 'past_due'] as const;
const THREAD_DESCRIPTION_EXCERPT_LENGTH = 120;

@Injectable()
export class MypageService {
  private readonly logger = new Logger(MypageService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(AVATAR_STORAGE)
    private readonly avatarStorage: AvatarStorage,
    @Inject(ACCOUNT_AUTH)
    private readonly accountAuth: AccountAuthGateway,
  ) {}

  async getProfile(userId: string): Promise<ProfileResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        email: true,
        createdAt: true,
        profile: {
          select: {
            nickname: true,
            avatarUrl: true,
            bio: true,
          },
        },
        _count: {
          select: {
            threads: true,
          },
        },
      },
    });

    if (!user) {
      throw AppException.notFound('ユーザーが見つかりません');
    }

    const profile =
      user.profile ??
      (await this.prisma.userProfile.upsert({
        where: { userId },
        update: {},
        create: {
          userId,
          nickname: createProfileNickname(user.name, user.email),
        },
        select: {
          nickname: true,
          avatarUrl: true,
          bio: true,
        },
      }));

    return {
      avatarUrl: profile.avatarUrl,
      nickname: profile.nickname,
      bio: profile.bio,
      registeredAt: user.createdAt.toISOString(),
      threadCount: user._count.threads,
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<ProfileResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { createdAt: true, _count: { select: { threads: true } } },
    });

    if (!user) {
      throw AppException.notFound('ユーザーが見つかりません');
    }

    const profile = await this.prisma.userProfile.upsert({
      where: { userId },
      update: {
        nickname: dto.nickname,
        ...(dto.bio !== undefined ? { bio: dto.bio } : {}),
      },
      create: {
        userId,
        nickname: dto.nickname,
        bio: dto.bio ?? null,
      },
      select: {
        nickname: true,
        avatarUrl: true,
        bio: true,
      },
    });

    return {
      avatarUrl: profile.avatarUrl,
      nickname: profile.nickname,
      bio: profile.bio,
      registeredAt: user.createdAt.toISOString(),
      threadCount: user._count.threads,
    };
  }

  async uploadAvatar(userId: string, file?: UploadedAvatarFile): Promise<AvatarResponseDto> {
    if (!file) {
      throw new BadRequestException('アバター画像を選択してください');
    }

    const key = createAvatarObjectKey(file);
    let currentProfile = await this.prisma.userProfile.findUnique({
      where: { userId },
      select: { avatarUrl: true },
    });

    if (!currentProfile) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, email: true },
      });
      if (!user) {
        throw AppException.notFound('ユーザーが見つかりません');
      }

      currentProfile = await this.prisma.userProfile.upsert({
        where: { userId },
        update: {},
        create: {
          userId,
          nickname: createProfileNickname(user.name, user.email),
        },
        select: { avatarUrl: true },
      });
    }

    const stored = await this.avatarStorage.save(key, file.buffer);

    try {
      await this.prisma.userProfile.update({
        where: { userId },
        data: { avatarUrl: stored.url },
      });
    } catch (error: unknown) {
      await this.avatarStorage.delete(stored.key);
      throw error;
    }

    if (currentProfile.avatarUrl) {
      const oldKey = this.avatarStorage.keyFromUrl(currentProfile.avatarUrl);
      if (oldKey) {
        try {
          await this.avatarStorage.delete(oldKey);
        } catch (error: unknown) {
          this.logger.warn(
            '更新前のアバターファイルを削除できませんでした。',
            error instanceof Error ? error.constructor.name : undefined,
          );
        }
      }
    }

    return { avatarUrl: stored.url };
  }

  async getAccount(userId: string): Promise<AccountResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        email: true,
        updatedAt: true,
        accounts: {
          where: { providerId: 'credential' },
          select: { id: true },
          take: 1,
        },
      },
    });

    if (!user) {
      throw AppException.notFound('ユーザーが見つかりません');
    }

    return {
      name: user.name,
      email: user.email,
      passwordConfigured: user.accounts.length > 0,
      updatedAt: user.updatedAt.toISOString(),
      emailChangePending: false,
    };
  }

  async updateAccount(
    userId: string,
    dto: UpdateAccountDto,
    headers: Headers,
  ): Promise<{ account: AccountResponseDto; setCookies: string[] }> {
    const currentUser = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, emailVerified: true },
    });

    if (!currentUser) {
      throw AppException.notFound('ユーザーが見つかりません');
    }

    const emailChanged = dto.email !== currentUser.email.toLowerCase();
    if (emailChanged) {
      const duplicate = await this.prisma.user.findUnique({
        where: { email: dto.email },
        select: { id: true },
      });

      if (duplicate && duplicate.id !== userId) {
        throw AppException.conflict('このメールアドレスは既に登録されています');
      }
    }

    const setCookies: string[] = [];
    if (emailChanged) {
      setCookies.push(...(await this.accountAuth.changeEmail(headers, dto.email)));
    }
    setCookies.push(...(await this.accountAuth.updateName(headers, dto.name)));

    const account = await this.getAccount(userId);
    account.emailChangePending = emailChanged && currentUser.emailVerified;

    return { account, setCookies };
  }

  updatePassword(dto: UpdatePasswordDto, headers: Headers): Promise<string[]> {
    return this.accountAuth.changePassword(headers, dto.currentPassword, dto.newPassword);
  }

  async getSubscription(userId: string): Promise<SubscriptionResponseDto> {
    let subscription: {
      plan: string;
      status: string;
      paymentMethodSummary: string | null;
      currentPeriodEnd: Date | null;
    } | null = null;

    for (const status of CURRENT_SUBSCRIPTION_STATUSES) {
      subscription = await this.prisma.subscription.findFirst({
        where: { userId, status },
        select: {
          plan: true,
          status: true,
          paymentMethodSummary: true,
          currentPeriodEnd: true,
        },
        orderBy: [{ currentPeriodEnd: 'desc' }, { updatedAt: 'desc' }],
      });

      if (subscription) {
        break;
      }
    }

    subscription ??= await this.prisma.subscription.findFirst({
      where: { userId },
      select: {
        plan: true,
        status: true,
        paymentMethodSummary: true,
        currentPeriodEnd: true,
      },
      orderBy: { updatedAt: 'desc' },
    });

    return {
      subscription: subscription ? this.toSubscriptionSummary(subscription) : null,
    };
  }

  async getThreads(
    userId: string,
    query: FindMypageThreadsQueryDto,
  ): Promise<PaginatedResponse<MypageThreadSummaryDto>> {
    const createdAt = this.buildThreadCreatedAtFilter(query);
    const where: Prisma.ThreadWhereInput = {
      userId,
      ...(query.status ? { status: query.status } : {}),
      ...(createdAt ? { createdAt } : {}),
    };
    const select = {
      id: true,
      title: true,
      description: true,
      createdAt: true,
      commentCount: true,
      status: true,
    } satisfies Prisma.ThreadSelect;

    const [threads, totalCount] = await this.prisma.$transaction([
      this.prisma.thread.findMany({
        where,
        select,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.thread.count({ where }),
    ]);

    return buildPaginatedResponse(
      threads.map((thread) => ({
        id: thread.id,
        title: thread.title,
        descriptionExcerpt: this.toDescriptionExcerpt(thread.description),
        createdAt: thread.createdAt.toISOString(),
        commentCount: thread.commentCount,
        status: thread.status,
      })),
      totalCount,
      query.page,
      query.limit,
    );
  }

  private buildThreadCreatedAtFilter(
    query: FindMypageThreadsQueryDto,
  ): Prisma.DateTimeFilter | undefined {
    const from = query.createdFrom ? new Date(query.createdFrom) : undefined;
    const to = query.createdTo ? new Date(query.createdTo) : undefined;

    if (from && to && from > to) {
      throw new BadRequestException('作成日の開始日時は終了日時以前を指定してください');
    }

    if (!from && !to) {
      return undefined;
    }

    return {
      ...(from ? { gte: from } : {}),
      ...(to ? { lte: to } : {}),
    };
  }

  private toDescriptionExcerpt(description: string | null): string | null {
    if (!description || description.length <= THREAD_DESCRIPTION_EXCERPT_LENGTH) {
      return description;
    }

    return `${description.slice(0, THREAD_DESCRIPTION_EXCERPT_LENGTH)}…`;
  }

  private toSubscriptionSummary(subscription: {
    plan: string;
    status: string;
    paymentMethodSummary: string | null;
    currentPeriodEnd: Date | null;
  }): SubscriptionSummaryDto {
    return {
      plan: subscription.plan,
      status: subscription.status,
      paymentMethodSummary: subscription.paymentMethodSummary,
      currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null,
    };
  }
}
