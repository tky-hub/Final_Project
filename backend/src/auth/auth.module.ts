import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { auth } from './auth';
import { AUTH_SESSION_READER, AuthSessionReader } from './auth-session-reader';
import { BetterAuthGuard } from './better-auth.guard';
import { USER_STATUS_READER, UserStatusReader } from './user-status-reader';
import { AdminGuard } from './admin.guard';
import { isUserRole } from './user-role';
import { USER_ROLE_READER, UserRoleReader } from './user-role-reader';
import { PrismaModule } from '../prisma/prisma.module';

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

function createUserRoleReader(prisma: PrismaService): UserRoleReader {
  return {
    findRole: async (userId) => {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });

      return isUserRole(user?.role) ? user.role : null;
    },
  };
}

@Module({
  imports: [PrismaModule],
  providers: [
    BetterAuthGuard,
    AdminGuard,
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
      provide: USER_ROLE_READER,
      inject: [PrismaService],
      useFactory: createUserRoleReader,
    },
  ],
  exports: [BetterAuthGuard, AdminGuard, AUTH_SESSION_READER, USER_STATUS_READER, USER_ROLE_READER],
})
export class AuthModule {}
