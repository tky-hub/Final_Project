import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { BetterAuthGuard } from '../../auth/better-auth.guard';
import { CurrentUserId } from '../../auth/current-user-id.decorator';
import { CreateFavoriteDto } from './dto/create-favorite.dto';
import { FavoriteStatusDto, FavoritesResponseDto } from './dto/favorite-response.dto';
import { FavoritesService } from './favorites.service';

@Controller('favorites')
@UseGuards(BetterAuthGuard)
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Get()
  @ApiOperation({ summary: 'ログインユーザーのお気に入りの山一覧を取得する' })
  @ApiOkResponse({ type: FavoritesResponseDto })
  findAll(@CurrentUserId() userId: string) {
    return this.favoritesService.findAll(userId);
  }

  @Post()
  @ApiOperation({ summary: '山をお気に入りに登録する' })
  @ApiOkResponse({ type: FavoriteStatusDto })
  add(@CurrentUserId() userId: string, @Body() dto: CreateFavoriteDto) {
    return this.favoritesService.add(userId, dto.mountainId);
  }

  @Delete(':mountainId')
  @ApiOperation({ summary: '山のお気に入り登録を解除する' })
  @ApiOkResponse({ type: FavoriteStatusDto })
  remove(@CurrentUserId() userId: string, @Param('mountainId') mountainId: string) {
    return this.favoritesService.remove(userId, mountainId);
  }
}
