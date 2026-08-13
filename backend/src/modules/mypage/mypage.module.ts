import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { PrismaModule } from '../../prisma/prisma.module';
import { MypageController } from './mypage.controller';
import { MypageService } from './mypage.service';
import { AVATAR_STORAGE } from './storage/avatar-storage';
import { LocalAvatarStorage } from './storage/local-avatar.storage';
import { BetterAuthAccountGateway } from './account-auth.gateway';
import { ACCOUNT_AUTH } from './account-auth.port';
import { WithdrawalService } from './withdrawal.service';
import { MemoriesService } from './memories.service';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [MypageController],
  providers: [
    MypageService,
    LocalAvatarStorage,
    BetterAuthAccountGateway,
    WithdrawalService,
    MemoriesService,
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
