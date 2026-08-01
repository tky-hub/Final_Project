import { Module } from '@nestjs/common';
import { MapPinsController } from './map-pins.controller';
import { MapPinsService } from './map-pins.service';
import { PrismaModule } from '../../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [MapPinsController],
  providers: [MapPinsService],
})
export class MapPinsModule {}
