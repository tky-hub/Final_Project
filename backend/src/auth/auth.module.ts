import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { auth } from './auth';
import { AUTH_SESSION_READER, AuthSessionReader } from './auth-session-reader';
import { BetterAuthGuard } from './better-auth.guard';
import { USER_STATUS_READER, UserStatusReader } from './user-status-reader';

const authSessionReader: AuthSessionReader = {
  getSession: (headers) => auth.api.getSession({ headers }),
};

function createUserStatusReader(prisma: PrismaService): UserStatusReader {
  return {
    findStatus: async (userId) => {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { status: true },
      });

      return user?.status ?? null;
    },
  };
}

@Module({
  providers: [
    BetterAuthGuard,
    {
      provide: AUTH_SESSION_READER,
      useValue: authSessionReader,
    },
    {
      provide: USER_STATUS_READER,
      inject: [PrismaService],
      useFactory: createUserStatusReader,
    },
  ],
  exports: [BetterAuthGuard],
})
export class AuthModule {}
