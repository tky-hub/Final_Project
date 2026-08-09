import { PrismaPg } from '@prisma/adapter-pg';
import { Logger } from '@nestjs/common';
import { PrismaClient } from '../generated/prisma/client';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { APIError } from 'better-auth/api';
import { createProfileNickname, parseTrustedOrigins } from './auth.utils';
import { sendPasswordResetEmail, sendVerificationEmail } from './auth-mailer';
import { assertUserRole } from './user-role';

const databaseUrl = process.env.DATABASE_URL;
const authSecret = process.env.BETTER_AUTH_SECRET;
const authBaseUrl = process.env.BETTER_AUTH_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required to configure Better Auth.');
}

if (!authSecret) {
  throw new Error('BETTER_AUTH_SECRET is required to configure Better Auth.');
}

if (!authBaseUrl) {
  throw new Error('BETTER_AUTH_URL is required to configure Better Auth.');
}

const adapter = new PrismaPg({ connectionString: databaseUrl });
const prisma = new PrismaClient({ adapter });
const authLogger = new Logger('BetterAuth');

export const USER_STATUSES = ['active', 'withdrawn'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const auth = betterAuth({
  appName: 'めぐり結び',
  baseURL: authBaseUrl,
  basePath: '/api/auth',
  secret: authSecret,
  trustedOrigins: parseTrustedOrigins(process.env.BETTER_AUTH_TRUSTED_ORIGINS),
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: ({ user, url }) => {
      void sendPasswordResetEmail({
        recipient: user.email,
        resetUrl: url,
      }).catch((error: unknown) => {
        authLogger.error(
          'パスワード再設定メールの送信に失敗しました。',
          error instanceof Error ? error.constructor.name : undefined,
        );
      });
      return Promise.resolve();
    },
  },
  user: {
    changeEmail: {
      enabled: true,
      updateEmailWithoutVerification: true,
    },
    additionalFields: {
      role: {
        type: 'string',
        required: true,
        defaultValue: 'user',
        input: false,
      },
      status: {
        type: 'string',
        required: true,
        defaultValue: 'active',
        input: false,
      },
    },
  },
  emailVerification: {
    sendVerificationEmail: ({ user, url }) => {
      void sendVerificationEmail({
        recipient: user.email,
        verificationUrl: url,
      }).catch((error: unknown) => {
        authLogger.error(
          'メールアドレス確認メールの送信に失敗しました。',
          error instanceof Error ? error.constructor.name : undefined,
        );
      });
      return Promise.resolve();
    },
  },
  advanced: {
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: (user) => {
          assertUserRole(user.role);
          return Promise.resolve({ data: user });
        },
        after: async (user) => {
          try {
            await prisma.userProfile.create({
              data: {
                userId: user.id,
                nickname: createProfileNickname(user.name, user.email),
              },
            });
          } catch {
            await prisma.user.delete({
              where: {
                id: user.id,
              },
            });

            // eslint-disable-next-line @typescript-eslint/only-throw-error
            throw new APIError('INTERNAL_SERVER_ERROR', {
              message: '公開プロフィールの作成に失敗しました。',
            });
          }
        },
      },
      update: {
        before: (user) => {
          if (user.role !== undefined) {
            assertUserRole(user.role);
          }
          return Promise.resolve({ data: user });
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const user = await prisma.user.findUnique({
            where: {
              id: session.userId,
            },
            select: {
              status: true,
            },
          });

          if (!user || user.status === 'withdrawn') {
            // eslint-disable-next-line @typescript-eslint/only-throw-error
            throw new APIError('FORBIDDEN', {
              message: 'このアカウントは利用できません。',
            });
          }

          return {
            data: session,
          };
        },
      },
    },
  },
});
