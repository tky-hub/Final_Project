import { ExecutionContext, HttpException } from '@nestjs/common';
import {
  MOUNTAIN_RECOMMENDATION_RATE_LIMIT,
  MountainRecommendationRateLimitGuard,
} from './mountain-recommendation-rate-limit.guard';

describe('MountainRecommendationRateLimitGuard', () => {
  it('同一IPの上限超過を429にする', () => {
    const guard = new MountainRecommendationRateLimitGuard();
    const context = {
      switchToHttp: () => ({
        getRequest: () => ({ ip: '203.0.113.1', socket: {} }),
      }),
    } as unknown as ExecutionContext;

    for (let count = 0; count < MOUNTAIN_RECOMMENDATION_RATE_LIMIT; count++) {
      expect(guard.canActivate(context)).toBe(true);
    }
    try {
      guard.canActivate(context);
      throw new Error('例外が必要です');
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(429);
    }
  });
});
