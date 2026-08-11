import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { AppException } from '../common/exceptions/app-exception';
import { AuthenticatedRequest } from './authenticated-request';
import { BetterAuthGuard } from './better-auth.guard';
import { USER_ROLE_READER, UserRoleReader } from './user-role-reader';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    private readonly betterAuthGuard: BetterAuthGuard,
    @Inject(USER_ROLE_READER)
    private readonly userRoleReader: UserRoleReader,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.auth?.userId) {
      await this.betterAuthGuard.canActivate(context);
    }

    const userId = request.auth?.userId;

    if (!userId) {
      throw AppException.unauthorized('ログインが必要です');
    }

    const role = await this.userRoleReader.findRole(userId);

    if (role !== 'admin') {
      throw AppException.forbidden('管理者権限が必要です');
    }

    request.auth = { userId, role };
    return true;
  }
}
