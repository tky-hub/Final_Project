import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

const threadSelect = {
  id: true,
  title: true,
  description: true,
  commentCount: true,
  status: true,
  lastCommentedAt: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      status: true,
      profile: {
        select: {
          nickname: true,
          avatarUrl: true,
        },
      },
    },
  },
  mountain: {
    select: {
      id: true,
      name: true,
      prefecture: true,
      elevation: true,
    },
  },
} satisfies Prisma.ThreadSelect;

export type ThreadRecord = Prisma.ThreadGetPayload<{ select: typeof threadSelect }>;

const commentSelect = {
  id: true,
  threadId: true,
  content: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      status: true,
      profile: {
        select: {
          nickname: true,
          avatarUrl: true,
        },
      },
    },
  },
} satisfies Prisma.CommentSelect;

export type CommentRecord = Prisma.CommentGetPayload<{ select: typeof commentSelect }>;

const reportSelect = {
  id: true,
  targetType: true,
  targetId: true,
  reasonCode: true,
  detail: true,
  status: true,
  createdAt: true,
} satisfies Prisma.ReportSelect;

export type ReportRecord = Prisma.ReportGetPayload<{ select: typeof reportSelect }>;

export interface ThreadOwnershipRecord {
  userId: string;
  deletedAt: Date | null;
  updatedAt: Date;
}

export interface CommentOwnershipRecord {
  userId: string;
  threadId: string;
  deletedAt: Date | null;
  updatedAt: Date;
  thread: {
    deletedAt: Date | null;
    status: string;
  };
}

@Injectable()
export class CommunityRepository {
  constructor(private readonly prisma: PrismaService) {}

  findThreads(
    where: Prisma.ThreadWhereInput,
    skip: number,
    take: number,
  ): Promise<[ThreadRecord[], number]> {
    return this.prisma.$transaction([
      this.prisma.thread.findMany({
        where,
        select: threadSelect,
        orderBy: [{ lastCommentedAt: 'desc' }, { id: 'desc' }],
        skip,
        take,
      }),
      this.prisma.thread.count({ where }),
    ]);
  }

  findThreadById(id: string): Promise<ThreadRecord | null> {
    return this.prisma.thread.findFirst({
      where: {
        id,
        deletedAt: null,
        status: { not: 'deleted' },
      },
      select: threadSelect,
    });
  }

  findComments(threadId: string, skip: number, take: number): Promise<[CommentRecord[], number]> {
    const where: Prisma.CommentWhereInput = {
      threadId,
      deletedAt: null,
    };

    return this.prisma.$transaction([
      this.prisma.comment.findMany({
        where,
        select: commentSelect,
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        skip,
        take,
      }),
      this.prisma.comment.count({ where }),
    ]);
  }

  async createComment(
    threadId: string,
    userId: string,
    content: string,
    createdAt: Date,
  ): Promise<CommentRecord | null> {
    return this.prisma.$transaction(async (transaction) => {
      const updated = await transaction.thread.updateMany({
        where: {
          id: threadId,
          status: 'open',
          deletedAt: null,
        },
        data: {
          commentCount: { increment: 1 },
          lastCommentedAt: createdAt,
        },
      });

      if (updated.count === 0) {
        return null;
      }

      return transaction.comment.create({
        data: {
          threadId,
          userId,
          content,
          createdAt,
        },
        select: commentSelect,
      });
    });
  }

  findCommentOwnership(id: string): Promise<CommentOwnershipRecord | null> {
    return this.prisma.comment.findUnique({
      where: { id },
      select: {
        userId: true,
        threadId: true,
        deletedAt: true,
        updatedAt: true,
        thread: {
          select: {
            deletedAt: true,
            status: true,
          },
        },
      },
    });
  }

  async updateComment(
    id: string,
    expectedUpdatedAt: Date,
    content: string,
  ): Promise<CommentRecord | null> {
    const result = await this.prisma.comment.updateMany({
      where: {
        id,
        updatedAt: expectedUpdatedAt,
        deletedAt: null,
        thread: {
          deletedAt: null,
          status: { not: 'deleted' },
        },
      },
      data: { content },
    });

    if (result.count === 0) {
      return null;
    }

    return this.prisma.comment.findUnique({
      where: { id },
      select: commentSelect,
    });
  }

  async softDeleteComment(id: string, threadId: string, deletedAt: Date): Promise<boolean> {
    return this.prisma.$transaction(async (transaction) => {
      const deleted = await transaction.comment.updateMany({
        where: {
          id,
          threadId,
          deletedAt: null,
          thread: {
            deletedAt: null,
            status: { not: 'deleted' },
          },
        },
        data: { deletedAt },
      });

      if (deleted.count === 0) {
        return false;
      }

      const [commentCount, latestComment] = await Promise.all([
        transaction.comment.count({
          where: { threadId, deletedAt: null },
        }),
        transaction.comment.findFirst({
          where: { threadId, deletedAt: null },
          select: { createdAt: true },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        }),
      ]);
      const thread = await transaction.thread.findUniqueOrThrow({
        where: { id: threadId },
        select: { createdAt: true },
      });

      await transaction.thread.update({
        where: { id: threadId },
        data: {
          commentCount,
          lastCommentedAt: latestComment?.createdAt ?? thread.createdAt,
        },
      });

      return true;
    });
  }

  reportTargetExists(targetType: 'thread' | 'comment', targetId: string): Promise<boolean> {
    if (targetType === 'thread') {
      return this.prisma.thread
        .findFirst({
          where: { id: targetId, deletedAt: null, status: { not: 'deleted' } },
          select: { id: true },
        })
        .then((thread) => thread !== null);
    }

    return this.prisma.comment
      .findFirst({
        where: {
          id: targetId,
          deletedAt: null,
          thread: { deletedAt: null, status: { not: 'deleted' } },
        },
        select: { id: true },
      })
      .then((comment) => comment !== null);
  }

  unresolvedReportExists(
    reporterUserId: string,
    targetType: 'thread' | 'comment',
    targetId: string,
  ): Promise<boolean> {
    return this.prisma.report
      .findFirst({
        where: {
          reporterUserId,
          targetType,
          targetId,
          status: { in: ['pending', 'in_review'] },
        },
        select: { id: true },
      })
      .then((report) => report !== null);
  }

  createReport(data: Prisma.ReportUncheckedCreateInput): Promise<ReportRecord> {
    return this.prisma.report.create({ data, select: reportSelect });
  }

  findReportsByUser(
    reporterUserId: string,
    skip: number,
    take: number,
  ): Promise<[ReportRecord[], number]> {
    const where: Prisma.ReportWhereInput = { reporterUserId };
    return this.prisma.$transaction([
      this.prisma.report.findMany({
        where,
        select: reportSelect,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip,
        take,
      }),
      this.prisma.report.count({ where }),
    ]);
  }

  mountainExists(id: string): Promise<boolean> {
    return this.prisma.mountain
      .findUnique({
        where: { id },
        select: { id: true },
      })
      .then((mountain) => mountain !== null);
  }

  createThread(data: Prisma.ThreadUncheckedCreateInput): Promise<ThreadRecord> {
    return this.prisma.thread.create({
      data,
      select: threadSelect,
    });
  }

  findThreadOwnership(id: string): Promise<ThreadOwnershipRecord | null> {
    return this.prisma.thread.findUnique({
      where: { id },
      select: {
        userId: true,
        deletedAt: true,
        updatedAt: true,
      },
    });
  }

  async updateThread(
    id: string,
    expectedUpdatedAt: Date,
    data: Prisma.ThreadUpdateManyMutationInput,
  ): Promise<ThreadRecord | null> {
    const result = await this.prisma.thread.updateMany({
      where: {
        id,
        updatedAt: expectedUpdatedAt,
        deletedAt: null,
        status: { not: 'deleted' },
      },
      data,
    });

    if (result.count === 0) {
      return null;
    }

    return this.findThreadById(id);
  }

  async softDeleteThread(id: string, deletedAt: Date): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      await transaction.thread.update({
        where: { id },
        data: {
          status: 'deleted',
          deletedAt,
        },
      });
      await transaction.comment.updateMany({
        where: {
          threadId: id,
          deletedAt: null,
        },
        data: { deletedAt },
      });
    });
  }

  findPublicProfile(userId: string) {
    return this.prisma.user.findFirst({
      where: {
        id: userId,
        status: 'active',
      },
      select: {
        id: true,
        profile: {
          select: {
            nickname: true,
            avatarUrl: true,
            bio: true,
          },
        },
      },
    });
  }
}
