import { Module } from '@nestjs/common';
import { SacredPlacesController } from './sacred-places.controller';
import { SacredPlacesService } from './sacred-places.service';
import { CategoriesController } from './categories/categories.controller';

@Module({
  controllers: [SacredPlacesController, CategoriesController],
  providers: [SacredPlacesService],
})
export class SacredPlacesModule {}
