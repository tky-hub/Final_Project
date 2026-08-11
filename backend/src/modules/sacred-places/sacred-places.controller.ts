import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { SacredPlacesService } from './sacred-places.service';
import { FindSacredPlacesQueryDto } from './dto/find-sacred-places-query.dto';
import {
  SacredPlaceDetailDto,
  SacredPlaceListItemDto,
  SacredPlaceSummaryDto,
} from './dto/sacred-place-response.dto';

@Controller('sacred-places')
export class SacredPlacesController {
  constructor(private readonly sacredPlacesService: SacredPlacesService) {}

  @Get()
  @ApiOkResponse({ type: SacredPlaceListItemDto, isArray: true })
  findAll(@Query() query: FindSacredPlacesQueryDto) {
    return this.sacredPlacesService.findAll(query);
  }

  @Get(':id')
  @ApiOkResponse({ type: SacredPlaceSummaryDto })
  findOne(@Param('id') id: string) {
    return this.sacredPlacesService.findOne(id);
  }

  @Get(':id/detail')
  @ApiOkResponse({ type: SacredPlaceDetailDto })
  findDetail(@Param('id') id: string) {
    return this.sacredPlacesService.findDetail(id);
  }
}
