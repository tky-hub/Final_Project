import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { PrismaModule } from '../../prisma/prisma.module';
import { CommunityController } from './community.controller';
import { CommunityRateLimitGuard } from './community-rate-limit.guard';
import { CommunityRepository } from './community.repository';
import { CommunityService } from './community.service';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [CommunityController],
  providers: [CommunityService, CommunityRepository, CommunityRateLimitGuard],
})
export class CommunityModule {}
