import { HttpStatus } from '@nestjs/common';
import { ErrorCode } from '../../common/constants/error-code.enum';
import { AppException } from '../../common/exceptions/app-exception';
import {
  CommentRecord,
  CommunityRepository,
  ReportRecord,
  ThreadRecord,
} from './community.repository';
import { CommunityService } from './community.service';
import { FindCommentsQueryDto } from './dto/find-comments-query.dto';
import { FindThreadsQueryDto } from './dto/find-threads-query.dto';

describe('CommunityService', () => {
  const findThreadsMock = jest.fn();
  const findThreadByIdMock = jest.fn();
  const findPublicProfileMock = jest.fn();
  const mountainExistsMock = jest.fn();
  const createThreadMock = jest.fn();
  const findThreadOwnershipMock = jest.fn();
  const updateThreadMock = jest.fn();
  const softDeleteThreadMock = jest.fn();
  const findCommentsMock = jest.fn();
  const createCommentMock = jest.fn();
  const findCommentOwnershipMock = jest.fn();
  const updateCommentMock = jest.fn();
  const softDeleteCommentMock = jest.fn();
  const reportTargetExistsMock = jest.fn();
  const unresolvedReportExistsMock = jest.fn();
  const createReportMock = jest.fn();
  const findReportsByUserMock = jest.fn();
  const repository = {
    findThreads: findThreadsMock,
    findThreadById: findThreadByIdMock,
    findPublicProfile: findPublicProfileMock,
    mountainExists: mountainExistsMock,
    createThread: createThreadMock,
    findThreadOwnership: findThreadOwnershipMock,
    updateThread: updateThreadMock,
    softDeleteThread: softDeleteThreadMock,
    findComments: findCommentsMock,
    createComment: createCommentMock,
    findCommentOwnership: findCommentOwnershipMock,
    updateComment: updateCommentMock,
    softDeleteComment: softDeleteCommentMock,
    reportTargetExists: reportTargetExistsMock,
    unresolvedReportExists: unresolvedReportExistsMock,
    createReport: createReportMock,
    findReportsByUser: findReportsByUserMock,
  } as unknown as jest.Mocked<CommunityRepository>;
  const service = new CommunityService(repository);
  const now = new Date('2026-07-27T00:00:00.000Z');
  const thread: ThreadRecord = {
    id: 'thread-id',
    title: '高尾山について',
    description: '初心者向け情報',
    commentCount: 2,
    status: 'open',
    lastCommentedAt: now,
    createdAt: now,
    updatedAt: now,
    user: {
      id: 'user-id',
      status: 'active',
      profile: {
        nickname: '山好き',
        avatarUrl: '/uploads/avatar.png',
      },
    },
    mountain: {
      id: 'mountain-id',
      name: '高尾山',
      prefecture: '東京都',
      elevation: 599,
    },
  };
  const report: ReportRecord = {
    id: 'report-id',
    targetType: 'thread',
    targetId: 'f586c0df-14b2-42ba-a8b1-8850f60b006b',
    reasonCode: 'dangerous_information',
    detail: null,
    status: 'pending',
    createdAt: now,
  };
  const comment: CommentRecord = {
    id: 'comment-id',
    threadId: 'thread-id',
    content: '参考になりました',
    createdAt: now,
    updatedAt: now,
    user: {
      id: 'user-id',
      status: 'active',
      profile: {
        nickname: '山好き',
        avatarUrl: '/uploads/avatar.png',
      },
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('一覧条件を組み立て、公開情報だけをマッピングする', async () => {
    findThreadsMock.mockResolvedValue([[thread], 1]);
    const query = Object.assign(new FindThreadsQueryDto(), {
      keyword: '高尾',
      status: 'open' as const,
      mountainId: 'f586c0df-14b2-42ba-a8b1-8850f60b006b',
    });

    await expect(service.findAll(query)).resolves.toMatchObject({
      totalCount: 1,
      items: [
        {
          id: 'thread-id',
          author: {
            userId: 'user-id',
            nickname: '山好き',
            avatarUrl: '/uploads/avatar.png',
          },
        },
      ],
    });
    expect(findThreadsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        deletedAt: null,
        status: 'open',
        mountainId: query.mountainId,
      }),
      0,
      20,
    );
  });

  it('削除済みを除外して最新コメント順の詳細を返す', async () => {
    findThreadByIdMock.mockResolvedValue(thread);

    const result = await service.findOne('thread-id');
    expect(result.id).toBe('thread-id');
    expect(typeof result.safetyNotice).toBe('string');
  });

  it('退会済みユーザーの投稿者名を固定表示へ差し替える', async () => {
    findThreadsMock.mockResolvedValue([
      [
        {
          ...thread,
          user: {
            ...thread.user,
            status: 'withdrawn',
          },
        },
      ],
      1,
    ]);

    const result = await service.findAll(new FindThreadsQueryDto());

    expect(result.items[0].author).toEqual({
      userId: 'user-id',
      nickname: '退会済みユーザー',
      avatarUrl: '/uploads/avatar.png',
    });
  });

  it('存在しないスレッドはTHREAD_NOT_FOUNDを返す', async () => {
    findThreadByIdMock.mockResolvedValue(null);

    await expect(service.findOne('missing')).rejects.toMatchObject({
      code: ErrorCode.THREAD_NOT_FOUND,
      status: HttpStatus.NOT_FOUND,
    });
  });

  it('山なしでスレッドを既定値付きで作成する', async () => {
    createThreadMock.mockResolvedValue(thread);

    await expect(service.create('user-id', { title: '高尾山について' })).resolves.toMatchObject({
      id: 'thread-id',
      status: 'open',
    });
    expect(mountainExistsMock).not.toHaveBeenCalled();
    expect(createThreadMock).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-id',
        mountainId: null,
        commentCount: 0,
        status: 'open',
        lastCommentedAt: expect.any(Date) as Date,
        createdAt: expect.any(Date) as Date,
      }),
    );
  });

  it('存在しない山を指定した作成はMOUNTAIN_NOT_FOUNDを返す', async () => {
    mountainExistsMock.mockResolvedValue(false);

    await expect(
      service.create('user-id', {
        title: '山の話',
        mountainId: 'f586c0df-14b2-42ba-a8b1-8850f60b006b',
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.MOUNTAIN_NOT_FOUND,
      status: HttpStatus.NOT_FOUND,
    });
    expect(createThreadMock).not.toHaveBeenCalled();
  });

  it('本人がupdatedAt一致でスレッドを更新できる', async () => {
    findThreadOwnershipMock.mockResolvedValue({
      userId: 'user-id',
      deletedAt: null,
      updatedAt: now,
    });
    updateThreadMock.mockResolvedValue({
      ...thread,
      title: '更新後タイトル',
    });

    await expect(
      service.update('thread-id', 'user-id', {
        title: '更新後タイトル',
        updatedAt: now.toISOString(),
      }),
    ).resolves.toMatchObject({ title: '更新後タイトル' });
    expect(updateThreadMock).toHaveBeenCalledWith('thread-id', now, { title: '更新後タイトル' });
  });

  it('他ユーザーによる更新を403で拒否する', async () => {
    findThreadOwnershipMock.mockResolvedValue({
      userId: 'owner-id',
      deletedAt: null,
      updatedAt: now,
    });

    await expect(
      service.update('thread-id', 'other-id', {
        title: '更新後',
        updatedAt: now.toISOString(),
      }),
    ).rejects.toMatchObject({ status: HttpStatus.FORBIDDEN });
    expect(updateThreadMock).not.toHaveBeenCalled();
  });

  it('updatedAtが競合した場合は409を返す', async () => {
    findThreadOwnershipMock.mockResolvedValue({
      userId: 'user-id',
      deletedAt: null,
      updatedAt: now,
    });
    updateThreadMock.mockResolvedValue(null);

    await expect(
      service.update('thread-id', 'user-id', {
        title: '更新後',
        updatedAt: now.toISOString(),
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.CONFLICT,
      status: HttpStatus.CONFLICT,
    });
  });

  it('本人のスレッドと関連コメントを論理削除する', async () => {
    findThreadOwnershipMock.mockResolvedValue({
      userId: 'user-id',
      deletedAt: null,
      updatedAt: now,
    });
    softDeleteThreadMock.mockResolvedValue(undefined);

    await service.remove('thread-id', 'user-id');

    expect(softDeleteThreadMock).toHaveBeenCalledWith('thread-id', expect.any(Date) as Date);
  });

  it('削除済みスレッドの再削除は404を返す', async () => {
    findThreadOwnershipMock.mockResolvedValue({
      userId: 'user-id',
      deletedAt: now,
      updatedAt: now,
    });

    await expect(service.remove('thread-id', 'user-id')).rejects.toMatchObject({
      code: ErrorCode.THREAD_NOT_FOUND,
      status: HttpStatus.NOT_FOUND,
    });
    expect(softDeleteThreadMock).not.toHaveBeenCalled();
  });

  it('作成日の開始が終了より後なら400を返す', async () => {
    const query = Object.assign(new FindThreadsQueryDto(), {
      createdFrom: '2026-07-28T00:00:00.000Z',
      createdTo: '2026-07-27T00:00:00.000Z',
    });

    await expect(service.findAll(query)).rejects.toBeInstanceOf(AppException);
    expect(findThreadsMock).not.toHaveBeenCalled();
  });

  it('公開プロフィールは公開項目だけを返す', async () => {
    findPublicProfileMock.mockResolvedValue({
      id: 'user-id',
      profile: {
        nickname: '山好き',
        avatarUrl: '/uploads/avatar.png',
        bio: '週末登山',
      },
    });

    await expect(service.findPublicProfile('user-id')).resolves.toEqual({
      userId: 'user-id',
      nickname: '山好き',
      avatarUrl: '/uploads/avatar.png',
      bio: '週末登山',
      profileRegistered: true,
    });
  });

  it('コメント一覧をページネーション付きで返す', async () => {
    findThreadByIdMock.mockResolvedValue(thread);
    findCommentsMock.mockResolvedValue([[comment], 1]);
    const query = new FindCommentsQueryDto();

    await expect(service.findComments('thread-id', query)).resolves.toMatchObject({
      totalCount: 1,
      items: [{ id: 'comment-id', author: { userId: 'user-id', nickname: '山好き' } }],
    });
    expect(findCommentsMock).toHaveBeenCalledWith('thread-id', 0, 20);
  });

  it('openスレッドへコメントを作成する', async () => {
    findThreadByIdMock.mockResolvedValue(thread);
    createCommentMock.mockResolvedValue(comment);

    await expect(
      service.createComment('thread-id', 'user-id', { content: '参考になりました' }),
    ).resolves.toMatchObject({ id: 'comment-id' });
    expect(createCommentMock).toHaveBeenCalledWith(
      'thread-id',
      'user-id',
      '参考になりました',
      expect.any(Date),
    );
  });

  it('closedスレッドへのコメント作成を拒否する', async () => {
    findThreadByIdMock.mockResolvedValue({ ...thread, status: 'closed' });

    await expect(
      service.createComment('thread-id', 'user-id', { content: '投稿不可' }),
    ).rejects.toMatchObject({ code: ErrorCode.THREAD_NOT_FOUND, status: HttpStatus.NOT_FOUND });
    expect(createCommentMock).not.toHaveBeenCalled();
  });

  it('本人のコメントを楽観的ロック付きで更新する', async () => {
    findCommentOwnershipMock.mockResolvedValue({
      userId: 'user-id',
      threadId: 'thread-id',
      deletedAt: null,
      updatedAt: now,
      thread: { deletedAt: null, status: 'open' },
    });
    updateCommentMock.mockResolvedValue({ ...comment, content: '更新後' });

    await expect(
      service.updateComment('comment-id', 'user-id', {
        content: '更新後',
        updatedAt: now.toISOString(),
      }),
    ).resolves.toMatchObject({ content: '更新後' });
  });

  it('他ユーザーによるコメント削除を403で拒否する', async () => {
    findCommentOwnershipMock.mockResolvedValue({
      userId: 'other-user',
      threadId: 'thread-id',
      deletedAt: null,
      updatedAt: now,
      thread: { deletedAt: null, status: 'open' },
    });

    await expect(service.removeComment('comment-id', 'user-id')).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      status: HttpStatus.FORBIDDEN,
    });
    expect(softDeleteCommentMock).not.toHaveBeenCalled();
  });

  it('コメント削除とスレッド集計値の再計算をRepositoryへ委譲する', async () => {
    findCommentOwnershipMock.mockResolvedValue({
      userId: 'user-id',
      threadId: 'thread-id',
      deletedAt: null,
      updatedAt: now,
      thread: { deletedAt: null, status: 'open' },
    });
    softDeleteCommentMock.mockResolvedValue(true);

    await expect(service.removeComment('comment-id', 'user-id')).resolves.toBeUndefined();
    expect(softDeleteCommentMock).toHaveBeenCalledWith('comment-id', 'thread-id', expect.any(Date));
  });

  it('存在する対象への通報をpendingで作成する', async () => {
    reportTargetExistsMock.mockResolvedValue(true);
    unresolvedReportExistsMock.mockResolvedValue(false);
    createReportMock.mockResolvedValue(report);

    await expect(
      service.createReport('user-id', {
        targetType: 'thread',
        targetId: report.targetId,
        reasonCode: 'dangerous_information',
      }),
    ).resolves.toEqual(report);
    expect(createReportMock).toHaveBeenCalledWith(
      expect.objectContaining({ reporterUserId: 'user-id', status: 'pending' }),
    );
  });

  it('削除済み・存在しない通報対象は404を返す', async () => {
    reportTargetExistsMock.mockResolvedValue(false);

    await expect(
      service.createReport('user-id', {
        targetType: 'comment',
        targetId: report.targetId,
        reasonCode: 'nuisance',
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.REPORT_TARGET_NOT_FOUND,
      status: HttpStatus.NOT_FOUND,
    });
  });

  it('登録前に未対応の重複通報を409で拒否する', async () => {
    reportTargetExistsMock.mockResolvedValue(true);
    unresolvedReportExistsMock.mockResolvedValue(true);

    await expect(
      service.createReport('user-id', {
        targetType: 'thread',
        targetId: report.targetId,
        reasonCode: 'other',
      }),
    ).rejects.toMatchObject({ code: ErrorCode.CONFLICT, status: HttpStatus.CONFLICT });
    expect(createReportMock).not.toHaveBeenCalled();
  });

  it('同時通報によるDB一意制約違反を409へ変換する', async () => {
    reportTargetExistsMock.mockResolvedValue(true);
    unresolvedReportExistsMock.mockResolvedValue(false);
    createReportMock.mockRejectedValue({ code: 'P2002' });

    await expect(
      service.createReport('user-id', {
        targetType: 'thread',
        targetId: report.targetId,
        reasonCode: 'other',
      }),
    ).rejects.toMatchObject({ code: ErrorCode.CONFLICT, status: HttpStatus.CONFLICT });
  });

  it('本人の通報だけをページネーション付きで返す', async () => {
    findReportsByUserMock.mockResolvedValue([[report], 1]);
    const query = Object.assign(new FindCommentsQueryDto(), { page: 1, limit: 20 });

    await expect(service.findMyReports('user-id', query)).resolves.toEqual({
      items: [report],
      page: 1,
      limit: 20,
      totalCount: 1,
      hasNext: false,
    });
    expect(findReportsByUserMock).toHaveBeenCalledWith('user-id', 0, 20);
  });
});
