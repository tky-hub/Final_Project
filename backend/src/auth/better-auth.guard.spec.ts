import { ExecutionContext } from '@nestjs/common';
import { BetterAuthGuard } from './better-auth.guard';
import { AuthSessionReader } from './auth-session-reader';
import { AuthenticatedRequest } from './authenticated-request';
import { UserStatusReader } from './user-status-reader';

describe('BetterAuthGuard', () => {
  const getSession = jest.fn();
  const findStatus = jest.fn();
  const sessionReader = { getSession } as AuthSessionReader;
  const userStatusReader = { findStatus } as UserStatusReader;
  const guard = new BetterAuthGuard(sessionReader, userStatusReader);

  function createContext(request: Partial<AuthenticatedRequest>) {
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as ExecutionContext;
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('セッションのユーザーIDを認証コンテキストへ設定する', async () => {
    const request = {
      headers: {},
      body: { userId: 'spoofed-user-id' },
    } as Partial<AuthenticatedRequest>;
    getSession.mockResolvedValue({ user: { id: 'session-user-id', role: 'user' } });
    findStatus.mockResolvedValue('active');

    await expect(guard.canActivate(createContext(request))).resolves.toBe(true);
    expect(findStatus).toHaveBeenCalledWith('session-user-id');
    expect(request.auth).toEqual({ userId: 'session-user-id', role: 'user' });
  });

  it('未ログインの場合は401にする', async () => {
    getSession.mockResolvedValue(null);

    await expect(guard.canActivate(createContext({ headers: {} }))).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      status: 401,
    });
    expect(findStatus).not.toHaveBeenCalled();
  });

  it('ログアウト後の無効なセッションは401にする', async () => {
    getSession.mockResolvedValue(null);

    await expect(
      guard.canActivate(createContext({ headers: { cookie: '' } })),
    ).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      status: 401,
    });
  });

  it('セッションのユーザーが存在しない場合は401にする', async () => {
    getSession.mockResolvedValue({ user: { id: 'missing-user-id' } });
    findStatus.mockResolvedValue(null);

    await expect(guard.canActivate(createContext({ headers: {} }))).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      status: 401,
    });
  });

  it('退会済みユーザーは403にする', async () => {
    getSession.mockResolvedValue({ user: { id: 'withdrawn-user-id' } });
    findStatus.mockResolvedValue('withdrawn');

    await expect(guard.canActivate(createContext({ headers: {} }))).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
  });
});
