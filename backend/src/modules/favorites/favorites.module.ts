import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { PrismaModule } from '../../prisma/prisma.module';
import { FavoritesController } from './favorites.controller';
import { FavoritesService } from './favorites.service';
import { MountainSacredPlacesController } from './mountain-sacred-places.controller';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [FavoritesController, MountainSacredPlacesController],
  providers: [FavoritesService],
})
export class FavoritesModule {}
