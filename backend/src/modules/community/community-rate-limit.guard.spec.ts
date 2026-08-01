import { ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import {
  CommunityRateLimitGuard,
  COMMUNITY_READ_RATE_LIMIT,
  COMMUNITY_WRITE_RATE_LIMIT,
} from './community-rate-limit.guard';

describe('CommunityRateLimitGuard', () => {
  it('上限を超えたリクエストを429で拒否する', () => {
    const guard = new CommunityRateLimitGuard();
    const request = {
      auth: { userId: 'user-id' },
      method: 'GET',
      baseUrl: '/api/community',
      path: '/threads',
    };
    const context = {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;

    for (let count = 0; count < COMMUNITY_READ_RATE_LIMIT; count += 1) {
      expect(guard.canActivate(context)).toBe(true);
    }

    try {
      guard.canActivate(context);
      throw new Error('429エラーが発生しませんでした');
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    }
  });

  it('書き込みリクエストには低い上限を適用する', () => {
    const guard = new CommunityRateLimitGuard();
    const request = {
      auth: { userId: 'user-id' },
      method: 'POST',
      baseUrl: '/api/community',
      path: '/threads',
    };
    const context = {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;

    for (let count = 0; count < COMMUNITY_WRITE_RATE_LIMIT; count += 1) {
      expect(guard.canActivate(context)).toBe(true);
    }

    expect(() => guard.canActivate(context)).toThrow(HttpException);
  });
});
