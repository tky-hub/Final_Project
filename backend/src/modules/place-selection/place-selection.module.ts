import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { PrismaModule } from '../../prisma/prisma.module';
import { PlaceSelectionController } from './place-selection.controller';
import { PlaceSelectionService } from './place-selection.service';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [PlaceSelectionController],
  providers: [PlaceSelectionService],
})
export class PlaceSelectionModule {}
