// common/decorators/current-user.decorator.ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
interface RequestWithUser {
  user?: { id: string };
}

/**
 * 【暫定実装・②のBetter Auth実装待ち】
 * Better Authの認証ガードがまだ実装されていないため、暫定的に
 * 固定のダミーユーザーIDを返す。②の実装が完了次第、
 * request.user から実際の認証ユーザー情報を取得する形に差し替える。
 */
export const CurrentUser = createParamDecorator((data: unknown, ctx: ExecutionContext): string => {
  const request = ctx.switchToHttp().getRequest<RequestWithUser>();
  // 本来は request.user.id のような形で取得する想定
  return request.user?.id ?? 'dummy-user-id-for-dev';
});
