import { AccountAuthGateway } from './account-auth.port';
import { WithdrawalService } from './withdrawal.service';
import type { PrismaService } from '../../prisma/prisma.service';

describe('WithdrawalService', () => {
  const subscriptionFindFirst = jest.fn();
  const userUpdateMany = jest.fn();
  const sessionDeleteMany = jest.fn();
  const transactionClient = {
    subscription: { findFirst: subscriptionFindFirst },
    user: { updateMany: userUpdateMany },
    session: { deleteMany: sessionDeleteMany },
  };
  const prismaTransaction = jest.fn(
    async (callback: (transaction: typeof transactionClient) => Promise<void>) =>
      callback(transactionClient),
  );
  const prisma = {
    $transaction: prismaTransaction,
  } as unknown as PrismaService;
  const accountAuth = {
    updateName: jest.fn(),
    changeEmail: jest.fn(),
    changePassword: jest.fn(),
    verifyPassword: jest.fn(),
  } as jest.Mocked<AccountAuthGateway>;
  const service = new WithdrawalService(prisma, accountAuth);

  beforeEach(() => {
    jest.clearAllMocks();
    accountAuth.verifyPassword.mockResolvedValue();
  });

  it('本人確認後、トランザクション内で論理退会して全セッションを削除する', async () => {
    subscriptionFindFirst.mockResolvedValue(null);
    userUpdateMany.mockResolvedValue({ count: 1 });
    sessionDeleteMany.mockResolvedValue({ count: 2 });

    await expect(
      service.withdraw(
        'session-user-id',
        { currentPassword: 'current-password' },
        new Headers({ cookie: 'session=test' }),
      ),
    ).resolves.toBeUndefined();

    expect(accountAuth.verifyPassword.mock.calls).toEqual([
      [expect.any(Headers), 'current-password'],
    ]);
    expect(subscriptionFindFirst.mock.calls).toEqual([
      [
        {
          where: {
            userId: 'session-user-id',
            status: { in: ['active', 'trialing', 'past_due'] },
          },
          select: { id: true, status: true },
        },
      ],
    ]);
    expect(userUpdateMany.mock.calls).toEqual([
      [
        {
          where: { id: 'session-user-id', status: 'active' },
          data: { status: 'withdrawn' },
        },
      ],
    ]);
    expect(sessionDeleteMany.mock.calls).toEqual([[{ where: { userId: 'session-user-id' } }]]);
  });

  it('有効な契約がある場合は409で退会を止める', async () => {
    subscriptionFindFirst.mockResolvedValue({
      id: 'subscription-id',
      status: 'active',
    });

    await expect(
      service.withdraw('session-user-id', { currentPassword: 'current-password' }, new Headers()),
    ).rejects.toMatchObject({ status: 409 });
    expect(userUpdateMany.mock.calls).toHaveLength(0);
    expect(sessionDeleteMany.mock.calls).toHaveLength(0);
  });

  it('本人確認に失敗した場合はDBを変更しない', async () => {
    accountAuth.verifyPassword.mockRejectedValue(new Error('invalid password'));

    await expect(
      service.withdraw('session-user-id', { currentPassword: 'wrong-password' }, new Headers()),
    ).rejects.toThrow('invalid password');
    expect(prismaTransaction.mock.calls).toHaveLength(0);
  });

  it('既に退会済みなら409を返してセッション削除へ進まない', async () => {
    subscriptionFindFirst.mockResolvedValue(null);
    userUpdateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.withdraw('session-user-id', { currentPassword: 'current-password' }, new Headers()),
    ).rejects.toMatchObject({ status: 409 });
    expect(sessionDeleteMany.mock.calls).toHaveLength(0);
  });
});
