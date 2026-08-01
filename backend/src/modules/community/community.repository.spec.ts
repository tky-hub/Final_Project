import { PrismaService } from '../../prisma/prisma.service';
import { CommunityRepository } from './community.repository';

describe('CommunityRepository コメント更新', () => {
  const threadUpdateMany = jest.fn();
  const threadUpdate = jest.fn();
  const threadFindUniqueOrThrow = jest.fn();
  const commentCreate = jest.fn();
  const commentUpdateMany = jest.fn();
  const commentCount = jest.fn();
  const commentFindFirst = jest.fn();
  const transaction = {
    thread: {
      updateMany: threadUpdateMany,
      update: threadUpdate,
      findUniqueOrThrow: threadFindUniqueOrThrow,
    },
    comment: {
      create: commentCreate,
      updateMany: commentUpdateMany,
      count: commentCount,
      findFirst: commentFindFirst,
    },
  };
  const prisma = {
    $transaction: jest.fn((callback: (client: typeof transaction) => unknown) =>
      callback(transaction),
    ),
  } as unknown as PrismaService;
  const repository = new CommunityRepository(prisma);
  const now = new Date('2026-07-30T00:00:00.000Z');

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('コメント作成とatomic incrementを同一トランザクションで行う', async () => {
    threadUpdateMany.mockResolvedValue({ count: 1 });
    commentCreate.mockResolvedValue({ id: 'comment-id' });

    await expect(repository.createComment('thread-id', 'user-id', '本文', now)).resolves.toEqual({
      id: 'comment-id',
    });
    expect(threadUpdateMany).toHaveBeenCalledWith({
      where: { id: 'thread-id', status: 'open', deletedAt: null },
      data: {
        commentCount: { increment: 1 },
        lastCommentedAt: now,
      },
    });
    expect(commentCreate).toHaveBeenCalled();
  });

  it('コメント削除後に件数と最終コメント日時を再計算する', async () => {
    const latest = new Date('2026-07-29T00:00:00.000Z');
    commentUpdateMany.mockResolvedValue({ count: 1 });
    commentCount.mockResolvedValue(2);
    commentFindFirst.mockResolvedValue({ createdAt: latest });
    threadFindUniqueOrThrow.mockResolvedValue({ createdAt: new Date('2026-07-01') });

    await expect(repository.softDeleteComment('comment-id', 'thread-id', now)).resolves.toBe(true);
    expect(threadUpdate).toHaveBeenCalledWith({
      where: { id: 'thread-id' },
      data: {
        commentCount: 2,
        lastCommentedAt: latest,
      },
    });
  });

  it('最後のコメント削除時はスレッド作成日時へ戻し、件数を0にする', async () => {
    const threadCreatedAt = new Date('2026-07-01T00:00:00.000Z');
    commentUpdateMany.mockResolvedValue({ count: 1 });
    commentCount.mockResolvedValue(0);
    commentFindFirst.mockResolvedValue(null);
    threadFindUniqueOrThrow.mockResolvedValue({ createdAt: threadCreatedAt });

    await repository.softDeleteComment('comment-id', 'thread-id', now);

    expect(threadUpdate).toHaveBeenCalledWith({
      where: { id: 'thread-id' },
      data: {
        commentCount: 0,
        lastCommentedAt: threadCreatedAt,
      },
    });
  });
});
