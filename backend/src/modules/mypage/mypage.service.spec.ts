import type { PrismaService } from '../../prisma/prisma.service';
import { AvatarStorage } from './storage/avatar-storage';
import { MypageService } from './mypage.service';
import { AccountAuthGateway } from './account-auth.port';
import { FindMypageThreadsQueryDto } from './dto/find-mypage-threads-query.dto';

describe('MypageService', () => {
  const userFindUnique = jest.fn();
  const profileFindUnique = jest.fn();
  const profileUpsert = jest.fn();
  const profileUpdate = jest.fn();
  const subscriptionFindFirst = jest.fn();
  const threadFindMany = jest.fn();
  const threadCount = jest.fn();
  const prismaTransaction = jest.fn((operations: Promise<unknown>[]) => Promise.all(operations));
  const prisma = {
    user: { findUnique: userFindUnique },
    userProfile: {
      findUnique: profileFindUnique,
      upsert: profileUpsert,
      update: profileUpdate,
    },
    subscription: { findFirst: subscriptionFindFirst },
    thread: {
      findMany: threadFindMany,
      count: threadCount,
    },
    $transaction: prismaTransaction,
  } as unknown as PrismaService;
  const storage = {
    save: jest.fn(),
    delete: jest.fn(),
    keyFromUrl: jest.fn(),
  } as jest.Mocked<AvatarStorage>;
  const accountAuth = {
    updateName: jest.fn(),
    changeEmail: jest.fn(),
    changePassword: jest.fn(),
    verifyPassword: jest.fn(),
  } as jest.Mocked<AccountAuthGateway>;
  const service = new MypageService(prisma, storage, accountAuth);
  const registeredAt = new Date('2026-07-01T00:00:00.000Z');

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('本人の公開プロフィールとスレッド数を返す', async () => {
    userFindUnique.mockResolvedValue({
      name: '山田',
      email: 'yamada@example.com',
      createdAt: registeredAt,
      profile: {
        nickname: 'やまだ',
        avatarUrl: '/avatar.png',
        bio: '登山が好きです',
      },
      _count: { threads: 3 },
    });

    await expect(service.getProfile('session-user-id')).resolves.toEqual({
      avatarUrl: '/avatar.png',
      nickname: 'やまだ',
      bio: '登山が好きです',
      registeredAt: registeredAt.toISOString(),
      threadCount: 3,
    });
    expect(userFindUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'session-user-id' } }),
    );
  });

  it('プロフィール未作成時は補完する', async () => {
    userFindUnique.mockResolvedValue({
      name: ' 山田 ',
      email: 'yamada@example.com',
      createdAt: registeredAt,
      profile: null,
      _count: { threads: 0 },
    });
    profileUpsert.mockResolvedValue({
      nickname: '山田',
      avatarUrl: null,
      bio: null,
    });

    await service.getProfile('session-user-id');

    expect(profileUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'session-user-id' },
        create: {
          userId: 'session-user-id',
          nickname: '山田',
        },
      }),
    );
  });

  it('セッションのユーザーIDだけを使ってプロフィールを更新する', async () => {
    userFindUnique.mockResolvedValue({
      createdAt: registeredAt,
      _count: { threads: 1 },
    });
    profileUpsert.mockResolvedValue({
      nickname: '新しい名前',
      avatarUrl: null,
      bio: null,
    });

    await service.updateProfile('session-user-id', {
      nickname: '新しい名前',
      bio: null,
    });

    expect(profileUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'session-user-id' },
        update: { nickname: '新しい名前', bio: null },
      }),
    );
  });

  it('アバター保存後にURLを更新し、以前のローカル画像を削除する', async () => {
    const buffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    profileFindUnique.mockResolvedValue({
      avatarUrl: 'http://localhost:3001/uploads/avatars/old.png',
    });
    storage.save.mockResolvedValue({
      key: 'avatars/new.png',
      url: 'http://localhost:3001/uploads/avatars/new.png',
    });
    storage.keyFromUrl.mockReturnValue('avatars/old.png');
    profileUpdate.mockResolvedValue({});

    await expect(
      service.uploadAvatar('session-user-id', {
        buffer,
        size: buffer.length,
        mimetype: 'image/png',
      }),
    ).resolves.toEqual({
      avatarUrl: 'http://localhost:3001/uploads/avatars/new.png',
    });
    expect(profileUpdate).toHaveBeenCalledWith({
      where: { userId: 'session-user-id' },
      data: {
        avatarUrl: 'http://localhost:3001/uploads/avatars/new.png',
      },
    });
    expect(storage.delete.mock.calls).toContainEqual(['avatars/old.png']);
  });

  it('DB更新失敗時は新しく保存したファイルを削除する', async () => {
    const buffer = Buffer.from([0xff, 0xd8, 0xff, 0x00]);
    profileFindUnique.mockResolvedValue({ avatarUrl: null });
    storage.save.mockResolvedValue({
      key: 'avatars/new.jpg',
      url: 'http://localhost:3001/uploads/avatars/new.jpg',
    });
    profileUpdate.mockRejectedValue(new Error('db update failed'));

    await expect(
      service.uploadAvatar('session-user-id', {
        buffer,
        size: buffer.length,
        mimetype: 'image/jpeg',
      }),
    ).rejects.toThrow('db update failed');
    expect(storage.delete.mock.calls).toContainEqual(['avatars/new.jpg']);
  });

  it('登録情報ではパスワードを取得せず設定済みフラグを返す', async () => {
    userFindUnique.mockResolvedValue({
      name: '山田 太郎',
      email: 'yamada@example.com',
      updatedAt: registeredAt,
      accounts: [{ id: 'credential-account-id' }],
    });

    await expect(service.getAccount('session-user-id')).resolves.toEqual({
      name: '山田 太郎',
      email: 'yamada@example.com',
      passwordConfigured: true,
      updatedAt: registeredAt.toISOString(),
      emailChangePending: false,
    });
    expect(userFindUnique).toHaveBeenCalledWith({
      where: { id: 'session-user-id' },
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
  });

  it('Better Authを使って本人の名前とメールアドレスを更新する', async () => {
    userFindUnique
      .mockResolvedValueOnce({
        email: 'old@example.com',
        emailVerified: false,
      })
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        name: '更新後の名前',
        email: 'new@example.com',
        updatedAt: registeredAt,
        accounts: [{ id: 'credential-account-id' }],
      });
    accountAuth.changeEmail.mockResolvedValue(['email-cookie']);
    accountAuth.updateName.mockResolvedValue(['name-cookie']);

    await expect(
      service.updateAccount(
        'session-user-id',
        { name: '更新後の名前', email: 'new@example.com' },
        new Headers({ cookie: 'session=test' }),
      ),
    ).resolves.toEqual({
      account: {
        name: '更新後の名前',
        email: 'new@example.com',
        passwordConfigured: true,
        updatedAt: registeredAt.toISOString(),
        emailChangePending: false,
      },
      setCookies: ['email-cookie', 'name-cookie'],
    });
    expect(accountAuth.changeEmail.mock.calls).toEqual([[expect.any(Headers), 'new@example.com']]);
    expect(accountAuth.updateName.mock.calls).toEqual([[expect.any(Headers), '更新後の名前']]);
  });

  it('メールアドレス重複時は409を返しBetter Authを呼ばない', async () => {
    userFindUnique
      .mockResolvedValueOnce({
        email: 'old@example.com',
        emailVerified: false,
      })
      .mockResolvedValueOnce({ id: 'another-user-id' });

    await expect(
      service.updateAccount(
        'session-user-id',
        { name: '山田 太郎', email: 'used@example.com' },
        new Headers(),
      ),
    ).rejects.toMatchObject({ status: 409 });
    expect(accountAuth.changeEmail.mock.calls).toHaveLength(0);
    expect(accountAuth.updateName.mock.calls).toHaveLength(0);
  });

  it('Better Authでパスワードを変更し他セッション無効化後のCookieを返す', async () => {
    accountAuth.changePassword.mockResolvedValue(['new-session-cookie']);

    await expect(
      service.updatePassword(
        {
          currentPassword: 'current-password',
          newPassword: 'new-password',
          confirmPassword: 'new-password',
        },
        new Headers({ cookie: 'session=test' }),
      ),
    ).resolves.toEqual(['new-session-cookie']);
    expect(accountAuth.changePassword.mock.calls).toEqual([
      [expect.any(Headers), 'current-password', 'new-password'],
    ]);
  });

  it('本人の現在契約を優先順位に従って返す', async () => {
    subscriptionFindFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({
      plan: 'premium',
      status: 'trialing',
      paymentMethodSummary: 'Visa 下4桁1234',
      currentPeriodEnd: registeredAt,
    });

    await expect(service.getSubscription('session-user-id')).resolves.toEqual({
      subscription: {
        plan: 'premium',
        status: 'trialing',
        paymentMethodSummary: 'Visa 下4桁1234',
        currentPeriodEnd: registeredAt.toISOString(),
      },
    });
    expect(subscriptionFindFirst.mock.calls).toEqual([
      [
        expect.objectContaining({
          where: { userId: 'session-user-id', status: 'active' },
        }),
      ],
      [
        expect.objectContaining({
          where: { userId: 'session-user-id', status: 'trialing' },
        }),
      ],
    ]);
  });

  it('契約レコードがない場合はsubscription nullを返す', async () => {
    subscriptionFindFirst.mockResolvedValue(null);

    await expect(service.getSubscription('session-user-id')).resolves.toEqual({
      subscription: null,
    });
    expect(subscriptionFindFirst.mock.calls).toHaveLength(4);
    expect(subscriptionFindFirst.mock.calls).toContainEqual([
      expect.objectContaining({ where: { userId: 'session-user-id' } }),
    ]);
  });

  it('本人のスレッドだけを作成日時降順・ページ指定で返す', async () => {
    const query = Object.assign(new FindMypageThreadsQueryDto(), {
      status: 'closed' as const,
      createdFrom: '2026-07-01T00:00:00.000Z',
      createdTo: '2026-07-31T23:59:59.999Z',
      page: 2,
      limit: 1,
    });
    threadFindMany.mockResolvedValue([
      {
        id: 'thread-id',
        title: 'テストスレッド',
        description: 'a'.repeat(121),
        createdAt: registeredAt,
        commentCount: 3,
        status: 'closed',
      },
    ]);
    threadCount.mockResolvedValue(2);

    await expect(service.getThreads('session-user-id', query)).resolves.toEqual({
      items: [
        {
          id: 'thread-id',
          title: 'テストスレッド',
          descriptionExcerpt: `${'a'.repeat(120)}…`,
          createdAt: registeredAt.toISOString(),
          commentCount: 3,
          status: 'closed',
        },
      ],
      page: 2,
      limit: 1,
      totalCount: 2,
      hasNext: false,
    });
    expect(threadFindMany.mock.calls).toEqual([
      [
        {
          where: {
            userId: 'session-user-id',
            status: 'closed',
            createdAt: {
              gte: new Date(query.createdFrom),
              lte: new Date(query.createdTo),
            },
          },
          select: {
            id: true,
            title: true,
            description: true,
            createdAt: true,
            commentCount: true,
            status: true,
          },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: 1,
          take: 1,
        },
      ],
    ]);
  });

  it('スレッド作成日の開始が終了より後の場合は400を返す', async () => {
    const query = Object.assign(new FindMypageThreadsQueryDto(), {
      createdFrom: '2026-08-01T00:00:00.000Z',
      createdTo: '2026-07-01T00:00:00.000Z',
    });

    await expect(service.getThreads('session-user-id', query)).rejects.toMatchObject({
      status: 400,
    });
    expect(threadFindMany.mock.calls).toHaveLength(0);
  });
});
