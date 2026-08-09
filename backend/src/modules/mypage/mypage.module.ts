import { Module } from '@nestjs/common';
import { auth } from '../../auth/auth';
import { AUTH_SESSION_READER, AuthSessionReader } from '../../auth/auth-session-reader';
import { BetterAuthGuard } from '../../auth/better-auth.guard';
import { USER_STATUS_READER, UserStatusReader } from '../../auth/user-status-reader';
import { PrismaService } from '../../prisma/prisma.service';
import { MypageController } from './mypage.controller';
import { MypageService } from './mypage.service';
import { AVATAR_STORAGE } from './storage/avatar-storage';
import { LocalAvatarStorage } from './storage/local-avatar.storage';
import { BetterAuthAccountGateway } from './account-auth.gateway';
import { ACCOUNT_AUTH } from './account-auth.port';
import { WithdrawalService } from './withdrawal.service';
import { isUserRole } from '../../auth/user-role';

const authSessionReader: AuthSessionReader = {
  getSession: async (headers) => {
    const session = await auth.api.getSession({ headers });
    if (!session || !isUserRole(session.user.role)) {
      return null;
    }
    return { user: { id: session.user.id, role: session.user.role } };
  },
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
  controllers: [MypageController],
  providers: [
    MypageService,
    BetterAuthGuard,
    LocalAvatarStorage,
    BetterAuthAccountGateway,
    WithdrawalService,
    {
      provide: AUTH_SESSION_READER,
      useValue: authSessionReader,
    },
    {
      provide: USER_STATUS_READER,
      inject: [PrismaService],
      useFactory: createUserStatusReader,
    },
    {
      provide: AVATAR_STORAGE,
      useExisting: LocalAvatarStorage,
    },
    {
      provide: ACCOUNT_AUTH,
      useExisting: BetterAuthAccountGateway,
    },
  ],
  exports: [MypageService],
})
export class MypageModule {}
