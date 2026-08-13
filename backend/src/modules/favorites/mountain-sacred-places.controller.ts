import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { BetterAuthGuard } from '../../auth/better-auth.guard';
import { RelatedSacredPlacesResponseDto } from './dto/favorite-response.dto';
import { FavoritesService } from './favorites.service';

@Controller('mountains')
@UseGuards(BetterAuthGuard)
export class MountainSacredPlacesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Get(':mountainId/sacred-places')
  @ApiOperation({ summary: '山に関連する聖地一覧を取得する' })
  @ApiOkResponse({ type: RelatedSacredPlacesResponseDto })
  findSacredPlaces(@Param('mountainId') mountainId: string) {
    return this.favoritesService.findSacredPlaces(mountainId);
  }
}
