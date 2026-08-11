import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { PrismaModule } from '../../prisma/prisma.module';
import { AdminPlacesController } from './admin-places.controller';
import { AdminPlacesService } from './admin-places.service';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [AdminPlacesController],
  providers: [AdminPlacesService],
})
export class AdminPlacesModule {}
