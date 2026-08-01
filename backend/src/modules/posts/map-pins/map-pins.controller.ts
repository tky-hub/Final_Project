import { Controller, Get, Query } from '@nestjs/common';
import { MapPinsService } from './map-pins.service';
import { FindMapPinsQueryDto } from './dto/find-map-pins-query.dto';
import { MapPinDto } from './dto/map-pin.dto';

/**
 * GET /api/map/pins
 * 地図表示用のピン一覧取得（API設計書4-3参照）。
 * UI設計書①7-5「地図表示用データ」に対応。
 */
@Controller('map/pins')
export class MapPinsController {
  constructor(private readonly mapPinsService: MapPinsService) {}

  @Get()
  async findAll(@Query() query: FindMapPinsQueryDto): Promise<MapPinDto[]> {
    return this.mapPinsService.findAll(query);
  }
}
