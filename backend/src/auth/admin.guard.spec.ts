import { ExecutionContext } from '@nestjs/common';
import { AdminGuard } from './admin.guard';
import { AuthenticatedRequest } from './authenticated-request';
import { BetterAuthGuard } from './better-auth.guard';
import { UserRoleReader } from './user-role-reader';
import { AppException } from '../common/exceptions/app-exception';

describe('AdminGuard', () => {
  const canActivateAuth = jest.fn();
  const findRole = jest.fn();
  const betterAuthGuard = { canActivate: canActivateAuth } as unknown as BetterAuthGuard;
  const roleReader = { findRole } as UserRoleReader;
  const guard = new AdminGuard(betterAuthGuard, roleReader);

  function createContext(request: Partial<AuthenticatedRequest>) {
    return {
      switchToHttp: () => ({ getRequest: () => request }),
    } as ExecutionContext;
  }

  beforeEach(() => {
    jest.clearAllMocks();
    canActivateAuth.mockImplementation((_context: ExecutionContext) => {
      const request = _context.switchToHttp().getRequest<AuthenticatedRequest>();
      request.auth = { userId: 'session-user-id' };
      return Promise.resolve(true);
    });
  });

  it('returns 401 when the request is unauthenticated', async () => {
    canActivateAuth.mockRejectedValue(AppException.unauthorized('ログインが必要です'));

    await expect(guard.canActivate(createContext({ headers: {} }))).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      status: 401,
    });
    expect(findRole).not.toHaveBeenCalled();
  });

  it('returns 403 for an authenticated regular user', async () => {
    findRole.mockResolvedValue('user');

    await expect(guard.canActivate(createContext({ headers: {} }))).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
    expect(findRole).toHaveBeenCalledWith('session-user-id');
  });

  it('allows an authenticated administrator', async () => {
    const request = { headers: {} } as Partial<AuthenticatedRequest>;
    findRole.mockResolvedValue('admin');

    await expect(guard.canActivate(createContext(request))).resolves.toBe(true);
    expect(request.auth).toEqual({ userId: 'session-user-id', role: 'admin' });
  });
});
