import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { AuthenticatedRequest } from '../../auth/authenticated-request';

export const COMMUNITY_READ_RATE_LIMIT = 120;
export const COMMUNITY_WRITE_RATE_LIMIT = 10;
export const COMMUNITY_READ_RATE_WINDOW_MS = 60_000;

interface RateBucket {
  count: number;
  resetAt: number;
}

@Injectable()
export class CommunityRateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, RateBucket>();

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const now = Date.now();
    const userKey = request.auth?.userId ?? request.ip ?? 'anonymous';
    const routeKey = `${request.method}:${request.baseUrl}${request.path}`;
    const key = `${userKey}:${routeKey}`;
    const current = this.buckets.get(key);

    if (!current || current.resetAt <= now) {
      this.buckets.set(key, {
        count: 1,
        resetAt: now + COMMUNITY_READ_RATE_WINDOW_MS,
      });
      return true;
    }

    const limit = request.method === 'GET' ? COMMUNITY_READ_RATE_LIMIT : COMMUNITY_WRITE_RATE_LIMIT;

    if (current.count >= limit) {
      throw new HttpException(
        'リクエスト回数が上限を超えました。しばらく待ってから再試行してください',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    current.count += 1;
    return true;
  }
}
