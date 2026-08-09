import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { LocationResolveService } from './location-resolve.service';
import { ResolveLocationDto } from './dto/resolve-location.dto';
import { LocationCandidateDto } from './dto/location-candidate.dto';
import { BetterAuthGuard } from '../../../auth/better-auth.guard';

/**
 * POST /api/posts/location/resolve
 * 投稿確定前のプレビュー用エンドポイント。
 * ここではDBへの保存は一切行わない（投稿確定は modules/posts の
 * POST /api/posts 側の責務。#76参照）。
 */
@Controller('posts/location')
export class LocationResolveController {
  constructor(private readonly locationResolveService: LocationResolveService) {}

  @Post('resolve')
  @UseGuards(BetterAuthGuard)
  async resolve(@Body() dto: ResolveLocationDto): Promise<{ candidates: LocationCandidateDto[] }> {
    const candidates = await this.locationResolveService.resolve(dto.prefecture, dto.placeName);
    return { candidates };
  }
}
