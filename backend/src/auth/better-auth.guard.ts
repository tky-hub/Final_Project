import { CanActivate, ExecutionContext, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { AppException } from '../common/exceptions/app-exception';
import { ErrorCode } from '../common/constants/error-code.enum';
import { AUTH_SESSION_READER, AuthSessionReader } from './auth-session-reader';
import { AuthenticatedRequest } from './authenticated-request';
import { USER_STATUS_READER, UserStatusReader } from './user-status-reader';
import { toWebHeaders } from './request-headers';

@Injectable()
export class BetterAuthGuard implements CanActivate {
  constructor(
    @Inject(AUTH_SESSION_READER)
    private readonly sessionReader: AuthSessionReader,
    @Inject(USER_STATUS_READER)
    private readonly userStatusReader: UserStatusReader,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const session = await this.sessionReader.getSession(toWebHeaders(request.headers));

    if (!session) {
      throw AppException.unauthorized('ログインが必要です');
    }

    const userStatus = await this.userStatusReader.findStatus(session.user.id);

    if (!userStatus) {
      throw new AppException({
        code: ErrorCode.UNAUTHORIZED,
        message: 'セッションが無効です',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }

    if (userStatus === 'withdrawn') {
      throw AppException.forbidden('退会済みのアカウントは利用できません');
    }

    request.auth = {
      userId: session.user.id,
      role: session.user.role,
    };

    return true;
  }
}
