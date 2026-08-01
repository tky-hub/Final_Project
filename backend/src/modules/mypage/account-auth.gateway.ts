import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { isAPIError } from 'better-auth/api';
import { auth } from '../../auth/auth';
import { AccountAuthGateway } from './account-auth.port';

function getSetCookies(headers: Headers): string[] {
  return headers.getSetCookie();
}

async function translateAuthError<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error: unknown) {
    if (isAPIError(error)) {
      if (error.status === 'UNAUTHORIZED') {
        throw new UnauthorizedException('セッションが無効です');
      }

      throw new BadRequestException('認証情報を確認してください');
    }

    throw error;
  }
}

@Injectable()
export class BetterAuthAccountGateway implements AccountAuthGateway {
  async updateName(headers: Headers, name: string): Promise<string[]> {
    const result = await translateAuthError(() =>
      auth.api.updateUser({
        body: { name },
        headers,
        returnHeaders: true,
      }),
    );

    return getSetCookies(result.headers);
  }

  async changeEmail(headers: Headers, newEmail: string): Promise<string[]> {
    const result = await translateAuthError(() =>
      auth.api.changeEmail({
        body: { newEmail },
        headers,
        returnHeaders: true,
      }),
    );

    return getSetCookies(result.headers);
  }

  async changePassword(
    headers: Headers,
    currentPassword: string,
    newPassword: string,
  ): Promise<string[]> {
    const result = await translateAuthError(() =>
      auth.api.changePassword({
        body: {
          currentPassword,
          newPassword,
          revokeOtherSessions: true,
        },
        headers,
        returnHeaders: true,
      }),
    );

    return getSetCookies(result.headers);
  }

  async verifyPassword(headers: Headers, password: string): Promise<void> {
    await translateAuthError(() =>
      auth.api.verifyPassword({
        body: { password },
        headers,
      }),
    );
  }
}
