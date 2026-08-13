import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthenticatedRequest } from './authenticated-request';
import { UserRole } from './user-role';

export const CurrentUserRole = createParamDecorator(
  (_data: unknown, context: ExecutionContext): UserRole => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const role = request.auth?.role;

    if (!role) {
      throw new UnauthorizedException('ログインが必要です');
    }

    return role;
  },
);
