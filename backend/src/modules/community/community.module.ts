import { Module } from '@nestjs/common';
import { auth } from '../../auth/auth';
import { AUTH_SESSION_READER, AuthSessionReader } from '../../auth/auth-session-reader';
import { BetterAuthGuard } from '../../auth/better-auth.guard';
import { USER_STATUS_READER, UserStatusReader } from '../../auth/user-status-reader';
import { PrismaService } from '../../prisma/prisma.service';
import { CommunityController } from './community.controller';
import { CommunityRateLimitGuard } from './community-rate-limit.guard';
import { CommunityRepository } from './community.repository';
import { CommunityService } from './community.service';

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
  controllers: [CommunityController],
  providers: [
    CommunityService,
    CommunityRepository,
    BetterAuthGuard,
    CommunityRateLimitGuard,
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
})
export class CommunityModule {}
