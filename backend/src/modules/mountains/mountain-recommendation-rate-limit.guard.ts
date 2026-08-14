import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';

export const MOUNTAIN_RECOMMENDATION_RATE_LIMIT = 10;
export const MOUNTAIN_RECOMMENDATION_RATE_WINDOW_MS = 60_000;

interface RateBucket {
  count: number;
  resetAt: number;
}

@Injectable()
export class MountainRecommendationRateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, RateBucket>();

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const now = Date.now();
    const key = request.ip ?? request.socket.remoteAddress ?? 'anonymous';
    const current = this.buckets.get(key);

    if (!current || current.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt: now + MOUNTAIN_RECOMMENDATION_RATE_WINDOW_MS });
      return true;
    }

    if (current.count >= MOUNTAIN_RECOMMENDATION_RATE_LIMIT) {
      throw new HttpException(
        'AI推薦のリクエスト回数が上限を超えました。しばらく待ってから再試行してください',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    current.count += 1;
    return true;
  }
}
